# Excalidraw Monorepo — Technical Architecture

This document describes the internal architecture of the Excalidraw monorepo as implemented in this repository. All claims are derived from source code under `packages/` and `excalidraw-app/`.

---

## 1. High-level Architecture

### Monorepo layout

The root [`package.json`](../../package.json) defines a Yarn workspaces monorepo:

- **`excalidraw-app`** — production web application (Vite + React)
- **`packages/*`** — publishable libraries and shared domain code
- **`examples/*`** — integration examples (excluded from root `tsc` via [`tsconfig.json`](../../tsconfig.json))

The build script `build:packages` runs packages in dependency order:

```
common → fractional-indexing → math → element → excalidraw
```

(see [`package.json` scripts](../../package.json))

### Three conceptual layers

| Layer | Location | Responsibility |
|-------|----------|----------------|
| **App shell** | [`excalidraw-app/`](../../excalidraw-app/) | Hosting, PWA, Firebase collaboration, Sentry, app-specific Jotai state |
| **Core library** | [`packages/excalidraw/`](../../packages/excalidraw/) | React `<Excalidraw>` component, UI chrome, actions, rendering orchestration, history |
| **Domain layer** | [`packages/common`](../../packages/common/), [`math`](../../packages/math/), [`fractional-indexing`](../../packages/fractional-indexing/), [`element`](../../packages/element/) | Shared utilities, geometry, element model, scene/store/delta |

The app shell is thin: [`excalidraw-app/index.tsx`](../../excalidraw-app/index.tsx) mounts [`ExcalidrawApp`](../../excalidraw-app/App.tsx), which renders the `<Excalidraw>` component from [`packages/excalidraw/index.tsx`](../../packages/excalidraw/index.tsx) and wires collaboration, storage, and analytics.

### Entry points

1. **App**: `createRoot(...).render(<ExcalidrawApp />)` in [`excalidraw-app/index.tsx`](../../excalidraw-app/index.tsx)
2. **Library**: `ExcalidrawBase` wraps the `App` class component inside `EditorJotaiProvider` in [`packages/excalidraw/index.tsx`](../../packages/excalidraw/index.tsx)
3. **Editor core**: `class App extends React.Component` in [`packages/excalidraw/components/App.tsx`](../../packages/excalidraw/components/App.tsx) — the central orchestrator

### App class as orchestrator

The `App` constructor (in [`App.tsx`](../../packages/excalidraw/components/App.tsx)) wires the major subsystems:

- `ActionManager` — dispatches user/API actions via `syncActionResult`
- `Scene` — ordered element collection and mutation notifications
- `Renderer` — viewport culling and renderable element computation
- `Store` + `History` — undo/redo via durable increments
- `rough.canvas` — shared RoughJS canvas for static rendering

Path aliases in development resolve `@excalidraw/*` imports directly to TypeScript sources via [`tsconfig.json`](../../tsconfig.json) paths and [`excalidraw-app/vite.config.mts`](../../excalidraw-app/vite.config.mts) `resolve.alias` entries — no `@excalidraw/*` packages appear in [`excalidraw-app/package.json`](../../excalidraw-app/package.json) dependencies.

### Layer diagram

```mermaid
flowchart TB
  subgraph appShell ["App Shell"]
    Index["excalidraw-app/index.tsx"]
    AppShell["excalidraw-app/App.tsx"]
    AppJotai["app-jotai.ts"]
  end

  subgraph coreLib ["Core Library"]
    ExcalIndex["packages/excalidraw/index.tsx"]
    AppClass["components/App.tsx"]
    Actions["actions/"]
    Canvases["components/canvases/"]
    Renderers["renderer/ + scene/"]
  end

  subgraph domain ["Domain Layer"]
    Common["@excalidraw/common"]
    Math["@excalidraw/math"]
    FracIdx["@excalidraw/fractional-indexing"]
    Element["@excalidraw/element"]
  end

  Index --> AppShell
  AppShell --> ExcalIndex
  ExcalIndex --> AppClass
  AppClass --> Actions
  AppClass --> Canvases
  AppClass --> Renderers
  AppClass --> Element
  Element --> Common
  Element --> Math
  Element --> FracIdx
  Math --> Common
  AppShell --> AppJotai
  AppClass --> Common
```

---

## 2. Data Flow

### Primary path: actions → scene → store → history → render

User input (pointer, keyboard, UI panels, imperative API) flows through the action system:

1. **Input** reaches `ActionManager` ([`actions/manager.tsx`](../../packages/excalidraw/actions/manager.tsx)) via keyboard handlers, `renderAction` panel callbacks, or `executeAction`.
2. **`action.perform`** runs with `(elements, appState, formData, app)` and returns an [`ActionResult`](../../packages/excalidraw/actions/types.ts) containing optional `elements`, `appState`, `files`, and a required `captureUpdate` flag.
3. **`ActionManager.updater`** forwards the result to `App.syncActionResult`.
4. **`syncActionResult`** ([`App.tsx`](../../packages/excalidraw/components/App.tsx)):
   - Calls `store.scheduleAction(actionResult.captureUpdate)`
   - Replaces scene elements via `scene.replaceAllElements` when `elements` is set
   - Merges `appState` via `setState`
   - Calls `scene.triggerUpdate()` if nothing else changed
5. **`componentDidUpdate`** calls `store.commit(elementsMap, this.state)` which flushes scheduled capture actions, computes deltas, and emits store increments.
6. **`History`** listens on `store.onDurableIncrementEmitter` and calls `history.record(increment.delta)` ([`App.tsx` componentDidMount setup](../../packages/excalidraw/components/App.tsx)).
7. **Render**: scene nonce change propagates through `Renderer.getRenderableElements` → `canvasNonce` → canvas `useEffect` redraws.

Actions are registered at module load time via [`actions/register.ts`](../../packages/excalidraw/actions/register.ts) (`register()` pushes to a global `actions` array); `App` calls `actionManager.registerAll(actions)` in its constructor.

### Secondary path: direct mutation during drag

During pointer drag/resize, the hot path bypasses full action round-trips:

1. `App` calls `scene.mutateElement(element, updates, { isDragging: true, ... })` ([`Scene.ts`](../../packages/element/src/Scene.ts))
2. [`mutateElement`](../../packages/element/src/mutateElement.ts) mutates the element in-place (bumps `version`/`versionNonce`) and invalidates shape cache
3. If the element version changed and `informMutation` is true, `Scene.triggerUpdate()` increments `sceneNonce` and notifies subscribers
4. React re-render + canvas effects redraw without necessarily scheduling an immediate undo capture (drag actions typically use `CaptureUpdateAction.EVENTUALLY` until finalize)

The low-level `mutateElement` function explicitly warns it **does not** trigger React updates — callers must use `scene.mutateElement` or the imperative API.

### Imperative / host API path

`App.updateScene` ([`App.tsx`](../../packages/excalidraw/components/App.tsx)) allows external callers (collaboration, file load, host apps) to push elements/appState with an explicit `captureUpdate`:

- `IMMEDIATELY` — undoable now
- `NEVER` — remote/init updates, never on undo stack
- `EVENTUALLY` — batched into a future capture (default)

It may call `store.scheduleMicroAction` before applying changes.

### Export path

Export bypasses the live canvas stack. [`scene/export.ts`](../../packages/excalidraw/scene/export.ts) builds off-screen canvases/SVG by calling:

- [`renderStaticScene`](../../packages/excalidraw/renderer/staticScene.ts) for raster export
- [`renderSceneToSvg`](../../packages/excalidraw/renderer/staticSvgScene.ts) for SVG export

Export sets `renderConfig.isExporting: true`, which changes drawing behavior in [`renderElement.ts`](../../packages/element/src/renderElement.ts) (direct draw instead of per-element canvas cache for some element types).

### Data flow sequence diagram

```mermaid
sequenceDiagram
  participant User
  participant ActionMgr as ActionManager
  participant Action as action.perform
  participant App as App.syncActionResult
  participant Scene as Scene
  participant React as React setState
  participant Store as Store
  participant History as History
  participant Renderer as Renderer
  participant Canvas as StaticCanvas useEffect

  User->>ActionMgr: keyboard / UI / API
  ActionMgr->>Action: perform(elements, appState, data, app)
  Action-->>ActionMgr: ActionResult
  ActionMgr->>App: syncActionResult(result)
  App->>Store: scheduleAction(captureUpdate)
  App->>Scene: replaceAllElements (if elements)
  App->>React: setState (if appState)
  React->>App: componentDidUpdate
  App->>Store: commit(elementsMap, appState)
  Store->>History: onDurableIncrementEmitter
  History->>History: record(delta)
  Scene->>Scene: triggerUpdate sceneNonce
  App->>Renderer: getRenderableElements
  Renderer-->>Canvas: canvasNonce changed
  Canvas->>Canvas: renderStaticScene
```

---

## 3. State Management

### AppState (React)

[`AppState`](../../packages/excalidraw/types.ts) is a large interface holding UI/editor state: active tool, selection, zoom/scroll, collaborators, dialogs, ephemeral creation state (`newElement`, `resizingElement`, `selectionElement`), theme, etc.

The `App` class holds this as React component state (`this.state`). Most UI and rendering reads from `this.state` directly.

[`appState.ts`](../../packages/excalidraw/appState.ts) provides defaults and helpers; it is not the runtime store.

### Scene elements

[`Scene`](../../packages/element/src/Scene.ts) owns the authoritative element arrays and maps:

- `elements` / `elementsMap` (including deleted)
- `nonDeletedElements` / `nonDeletedElementsMap`
- Frame-like element tracking
- Selection caches keyed by selection hash

`replaceAllElements` rebuilds maps, validates fractional indices (dev/test), and calls `triggerUpdate()`.

`sceneNonce` is a random integer regenerated on each update — used purely as a renderer cache-invalidation nonce ([`Scene.getSceneNonce()`](../../packages/element/src/Scene.ts)).

### ObservedAppState (undo/sync subset)

Not all `AppState` fields participate in undo/redo or collaboration deltas. [`ObservedAppState`](../../packages/excalidraw/types.ts) is a narrowed type; [`getObservedAppState`](../../packages/element/src/store.ts) extracts:

- `name`, `viewBackgroundColor`
- `editingGroupId`, `selectedElementIds`, `selectedGroupIds`
- `selectedLinearElement`, `croppingElementId`, `activeLockedId`, `lockedMultiSelections`

The `Store` snapshot tracks elements + observed app state only. Changes outside this subset (e.g. `collaborators`, `snapLines`) never reach the undo stack regardless of `captureUpdate`.

### Store + History + CaptureUpdateAction

[`Store`](../../packages/element/src/store.ts) (`packages/element/src/store.ts`) captures observed changes:

| Value | Meaning |
|-------|---------|
| `IMMEDIATELY` | Delta emitted now; pushed to undo stack via `History.record` |
| `NEVER` | Snapshot updated without durable increment (remote/init) |
| `EVENTUALLY` | Deferred until a later `IMMEDIATELY` commit coalesces it |

Flow:

1. `scheduleAction` / `scheduleMicroAction` queues capture intent
2. `commit` (called from `componentDidUpdate`) runs `flushMicroActions`, picks the highest-priority macro action (`IMMEDIATELY` wins over `EVENTUALLY`/`NEVER`), computes `StoreDelta` via [`delta.ts`](../../packages/element/src/delta.ts)
3. Durable increments emit on `onDurableIncrementEmitter`; ephemeral increments on `onStoreIncrementEmitter`
4. [`History`](../../packages/excalidraw/history.ts) stores inverted `HistoryDelta` entries for undo/redo

Undo/redo applies deltas via `HistoryDelta.applyTo`, excluding `version`/`versionNonce` so each undo/redo is treated as a new user action for collaboration.

### Jotai (peripheral UI only)

Core editor state is **not** in Jotai. Two isolated Jotai stores exist:

**Editor** — [`packages/excalidraw/editor-jotai.ts`](../../packages/excalidraw/editor-jotai.ts):

- Isolated via `jotai-scope` `createIsolation()`
- Used for language (`editorLangCodeAtom` in [`i18n.ts`](../../packages/excalidraw/i18n.ts)), library items ([`data/library.ts`](../../packages/excalidraw/data/library.ts)), scroll position hook, etc.
- Wrapped around `<Excalidraw>` in [`index.tsx`](../../packages/excalidraw/index.tsx) via `EditorJotaiProvider`

**App shell** — [`excalidraw-app/app-jotai.ts`](../../excalidraw-app/app-jotai.ts):

- Separate `appJotaiStore` for collaboration UI atoms (`collabAPIAtom`, `isCollaboratingAtom`, `isOfflineAtom`, etc.) in [`excalidraw-app/App.tsx`](../../excalidraw-app/App.tsx)

`App.updateEditorAtom` writes to `editorJotaiStore` and calls `triggerRender()` to sync the class component.

---

## 4. Rendering Pipeline

### Canvas stack (z-order)

Inside `App.render`, three canvas layers are stacked ([`App.tsx`](../../packages/excalidraw/components/App.tsx)):

1. **[`StaticCanvas`](../../packages/excalidraw/components/canvases/StaticCanvas.tsx)** — committed scene elements, grid, frames; uses the shared `this.canvas` + `this.rc` (RoughCanvas)
2. **[`NewElementCanvas`](../../packages/excalidraw/components/canvases/NewElementCanvas.tsx)** — in-progress element being drawn (when `newElement` is not rendered on the static layer); separate `<canvas>` ref
3. **[`InteractiveCanvas`](../../packages/excalidraw/components/canvases/InteractiveCanvas.tsx)** — selection handles, snap lines, remote cursors, scrollbars, binding highlights; pointer event target

Static and interactive canvases receive the same `canvasNonce` from the renderer; NewElementCanvas redraws on every effect run when mounted.

### sceneNonce → Renderer → canvasNonce → useEffect

[`Renderer`](../../packages/excalidraw/scene/Renderer.ts) (`packages/excalidraw/scene/Renderer.ts`):

- Filters visible elements via `isElementInViewport`
- Builds `RenderableElementsMap` excluding in-edit text and the live `newElement` (unless framed)
- Memoizes on viewport + `canvasNonce`

`canvasNonce` is computed as:

```ts
`${scene.getSceneNonce()}${newElement?.frameId ? `:${newElement.versionNonce}` : ""}`
```

Canvas components compare `canvasNonce` in `React.memo` equality checks and run `renderStaticScene` / `renderInteractiveScene` inside `useEffect` when it changes.

### renderElement → ShapeCache + rough.js

[`packages/element/src/renderElement.ts`](../../packages/element/src/renderElement.ts) is the per-element drawing entry:

- Uses [`ShapeCache.generateElementShape`](../../packages/element/src/shape.ts) backed by RoughJS (`roughjs`) for hand-drawn geometry
- [`shape.ts`](../../packages/element/src/shape.ts) also uses `@excalidraw/utils/shape` for geometric primitives and `perfect-freehand` for freedraw strokes

### Per-element cache vs export direct draw

For normal editing (`isExporting: false`), many element types render to an offscreen canvas cached in `elementWithCanvasCache` (`WeakMap` in `renderElement.ts`), then blit to the main canvas — reducing repeated RoughJS work during pan/zoom.

When `renderConfig.isExporting` is true (export path), elements like `freedraw` call `drawElementOnCanvas` directly without the cache path ([`renderElement.ts`](../../packages/element/src/renderElement.ts) ~line 847).

Static scene rendering supports throttling via [`isRenderThrottlingEnabled`](../../packages/excalidraw/reactUtils.ts) → [`renderStaticSceneThrottled`](../../packages/excalidraw/renderer/staticScene.ts).

### AnimationController (interactive layer)

[`InteractiveCanvas`](../../packages/excalidraw/components/canvases/InteractiveCanvas.tsx) starts [`AnimationController`](../../packages/excalidraw/renderer/animation.ts) with key `INTERACTIVE_SCENE_ANIMATION_KEY` when `canvasNonce` changes.

- Uses `requestAnimationFrame` when render throttling is enabled, otherwise `setTimeout(0)`
- Drives [`renderInteractiveScene`](../../packages/excalidraw/renderer/interactiveScene.ts) with `deltaTime` for animated overlays (e.g. binding highlights)
- Stops when animation state returns `undefined`

### Export reuse

[`scene/export.ts`](../../packages/excalidraw/scene/export.ts) reuses the same static renderers with export-specific `appState`/`renderConfig` rather than duplicating draw logic.

---

## 5. Package Dependencies

### Build order

From root [`package.json`](../../package.json) `build:packages`:

```
yarn build:common
  && yarn build:fractional-indexing
  && yarn build:math
  && yarn build:element
  && yarn build:excalidraw
```

`@excalidraw/utils` has its own `build:esm` script but is **not** in this chain — it is built separately when needed.

### Declared runtime dependencies

| Package | Depends on | Role |
|---------|------------|------|
| [`@excalidraw/common`](../../packages/common/package.json) | `tinycolor2` | Constants, utilities, theming helpers |
| [`@excalidraw/fractional-indexing`](../../packages/fractional-indexing/package.json) | (none) | Element ordering strings |
| [`@excalidraw/math`](../../packages/math/package.json) | `@excalidraw/common` | 2D vectors, lines, angles |
| [`@excalidraw/element`](../../packages/element/package.json) | `common`, `math`, `fractional-indexing` | Element types, Scene, Store, Delta, renderElement |
| [`@excalidraw/excalidraw`](../../packages/excalidraw/package.json) | `common`, `element`, `math` + UI deps (`roughjs`, `jotai`, `radix-ui`, …) | React editor component |
| [`@excalidraw/utils`](../../packages/utils/package.json) | `roughjs`, `perfect-freehand`, … (no `@excalidraw/element` in package.json) | Standalone export/encoding helpers |
| [`excalidraw-app`](../../excalidraw-app/package.json) | `react`, `firebase`, `jotai`, … | Production app shell |

Peer dependencies: `@excalidraw/excalidraw` requires `react` / `react-dom` ^17 || ^18 || ^19.

### Dev-time wiring (app → source)

[`excalidraw-app`](../../excalidraw-app/) imports `@excalidraw/excalidraw`, `@excalidraw/element`, etc., but those resolve to **source files** through Vite aliases ([`vite.config.mts`](../../excalidraw-app/vite.config.mts)), not to built `dist/` artifacts. TypeScript path mapping in root [`tsconfig.json`](../../tsconfig.json) mirrors the same layout.

Published npm packages consume built `dist/` outputs from each package's `build:esm` script.

### Circular and cross-layer couplings

Declared `package.json` dependencies form a clean DAG for the five core packages, but **source-level type and import couplings** exist:

- **`element` → `excalidraw` (types/runtime)**:
  - [`Scene.ts`](../../packages/element/src/Scene.ts) imports `AppState` from `../../excalidraw/types` (relative path, not package.json dep)
  - [`store.ts`](../../packages/element/src/store.ts) imports `App` and `AppState`/`ObservedAppState` from `@excalidraw/excalidraw`
  - Multiple element modules import `@excalidraw/excalidraw/types` (e.g. [`binding.ts`](../../packages/element/src/binding.ts), [`image.ts`](../../packages/element/src/image.ts))

- **`utils` → `excalidraw` (source imports, not in utils package.json deps)**:
  - [`packages/utils/src/export.ts`](../../packages/utils/src/export.ts) imports `@excalidraw/excalidraw/appState`, `scene/export`, `data/*`, etc.

- **`element` → `utils` (shape geometry)**:
  - [`shape.ts`](../../packages/element/src/shape.ts) imports `@excalidraw/utils/shape`

These couplings work in the monorepo via TS/Vite aliases and relative paths; extracting packages independently would require breaking these cycles.

### Package DAG

```mermaid
flowchart BT
  Common["@excalidraw/common"]
  FracIdx["@excalidraw/fractional-indexing"]
  Math["@excalidraw/math"]
  Element["@excalidraw/element"]
  Excalidraw["@excalidraw/excalidraw"]
  Utils["@excalidraw/utils"]
  App["excalidraw-app"]

  Math --> Common
  Element --> Common
  Element --> Math
  Element --> FracIdx
  Excalidraw --> Common
  Excalidraw --> Math
  Excalidraw --> Element
  App -.->|"Vite aliases to source"| Excalidraw
  App -.->|"Vite aliases to source"| Element
  App -.->|"Vite aliases to source"| Common
  Utils -.->|"source imports"| Excalidraw
  Element -.->|"types from excalidraw/types"| Excalidraw
  Element -.->|"@excalidraw/utils/shape"| Utils
```

Solid arrows = declared `package.json` dependencies. Dotted arrows = monorepo source couplings not reflected as npm deps.

---

## Key file index

| Concern | Primary files |
|---------|---------------|
| Workspaces & build | [`package.json`](../../package.json), [`tsconfig.json`](../../tsconfig.json) |
| App bootstrap | [`excalidraw-app/index.tsx`](../../excalidraw-app/index.tsx), [`excalidraw-app/App.tsx`](../../excalidraw-app/App.tsx) |
| Public API | [`packages/excalidraw/index.tsx`](../../packages/excalidraw/index.tsx) |
| Orchestrator | [`packages/excalidraw/components/App.tsx`](../../packages/excalidraw/components/App.tsx) |
| Actions | [`actions/types.ts`](../../packages/excalidraw/actions/types.ts), [`actions/manager.tsx`](../../packages/excalidraw/actions/manager.tsx), [`actions/register.ts`](../../packages/excalidraw/actions/register.ts) |
| Scene & elements | [`packages/element/src/Scene.ts`](../../packages/element/src/Scene.ts), [`mutateElement.ts`](../../packages/element/src/mutateElement.ts), [`types.ts`](../../packages/element/src/types.ts) |
| Store & deltas | [`packages/element/src/store.ts`](../../packages/element/src/store.ts), [`delta.ts`](../../packages/element/src/delta.ts) |
| History | [`packages/excalidraw/history.ts`](../../packages/excalidraw/history.ts) |
| Rendering | [`scene/Renderer.ts`](../../packages/excalidraw/scene/Renderer.ts), [`renderer/staticScene.ts`](../../packages/excalidraw/renderer/staticScene.ts), [`renderer/interactiveScene.ts`](../../packages/excalidraw/renderer/interactiveScene.ts), [`element/src/renderElement.ts`](../../packages/element/src/renderElement.ts) |
| Export | [`scene/export.ts`](../../packages/excalidraw/scene/export.ts) |
| Jotai | [`editor-jotai.ts`](../../packages/excalidraw/editor-jotai.ts), [`excalidraw-app/app-jotai.ts`](../../excalidraw-app/app-jotai.ts) |
