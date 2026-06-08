---
name: Technical Architecture Docs
overview: Create `docs/technical/architecture.md` by reverse-engineering the Excalidraw monorepo from source code, covering the five required sections with verified facts and Mermaid diagrams. CodeRabbit expects 100–700 lines, code-accurate content, and no upstream README copying.
todos:
  - id: setup-docs-dir
    content: Create docs/technical/ and scaffold architecture.md with five section headings
    status: pending
  - id: research-packages
    content: Read all package.json + tsconfig/vite aliases; draft Package Dependencies section with DAG diagram
    status: pending
  - id: research-architecture
    content: "Draft High-level Architecture: monorepo layers, App orchestrator, app vs library split"
    status: pending
  - id: research-state-flow
    content: Deep-read App.tsx, actions/, store.ts, history.ts; draft State Management + Data Flow with sequence diagram
    status: pending
  - id: research-rendering
    content: Deep-read canvases/, renderer/, renderElement.ts; draft Rendering Pipeline with layer diagram
    status: pending
  - id: verify-coderabbit
    content: Verify 100–700 lines, Mermaid syntax, facts against code; add file links and cross-references
    status: pending
isProject: false
---

# Technical Architecture Documentation Plan

## Deliverable

Single file: [`docs/technical/architecture.md`](docs/technical/architecture.md)

Required sections (from [`docs/walkthrough.md`](docs/walkthrough.md) and [`.coderabbit.yaml`](.coderabbit.yaml)):

1. High-level Architecture
2. Data Flow
3. State Management
4. Rendering Pipeline
5. Package Dependencies

**Constraints (CodeRabbit):** 100–700 lines, facts verified against code, preferably Mermaid diagrams, no placeholders or hallucinated APIs.

**Out of scope for this doc (separate Task 1 files):** Memory Bank files under `docs/memory/` — they overlap thematically but are shorter reference docs; `architecture.md` is the deep technical artifact.

---

## Research Method (Brownfield Archaeology)

Follow the walkthrough’s **Broad → Narrow → Deep → Verify** pattern:

| Phase  | Action                                                                                                                                                          |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Broad  | Skim monorepo layout: root [`package.json`](package.json), [`tsconfig.json`](tsconfig.json), [`excalidraw-app/vite.config.mts`](excalidraw-app/vite.config.mts) |
| Narrow | Read one “hub” file per concern (listed below)                                                                                                                  |
| Deep   | Trace one end-to-end path: e.g. keyboard shortcut → action → `syncActionResult` → `store.commit` → canvas redraw                                                |
| Verify | Cross-check every claim against file/line; run `yarn start` mentally against described flow                                                                     |

Do **not** rely on removed upstream README/dev-docs — only what exists in this snapshot.

---

## Document Structure and Source Files

### 1. High-level Architecture (~80–120 lines)

**Goal:** Explain the two-tier monorepo: reusable library vs. product app.

**Content to document:**

- **Monorepo:** Yarn workspaces — `excalidraw-app` + `packages/*` ([`package.json`](package.json) workspaces)
- **App shell:** [`excalidraw-app/index.tsx`](excalidraw-app/index.tsx) → [`excalidraw-app/App.tsx`](excalidraw-app/App.tsx) — Vite dev server, Firebase collab, Socket.IO, Sentry, PWA
- **Core library:** [`packages/excalidraw/index.tsx`](packages/excalidraw/index.tsx) — public `Excalidraw` React component + re-exports
- **Domain layer:** [`packages/element/`](packages/element/) — element types, `Scene`, `Store`, geometry/mutation
- **Shared utilities:** [`packages/common/`](packages/common/), [`packages/math/`](packages/math/), [`packages/fractional-indexing/`](packages/fractional-indexing/), [`packages/utils/`](packages/utils/)
- **Central orchestrator:** [`packages/excalidraw/components/App.tsx`](packages/excalidraw/components/App.tsx) — class component owning canvas refs, `ActionManager`, `History`, `Renderer`, `Scene`

**Mermaid diagram — system layers:**

```mermaid
flowchart TB
  subgraph app [excalidraw-app]
    AppShell[App.tsx host]
    Collab[Firebase / Socket.IO]
  end
  subgraph lib [packages/excalidraw]
    ExcalidrawComponent[Excalidraw component]
    AppClass[App class orchestrator]
    Actions[ActionManager]
    RendererMod[Renderer module]
  end
  subgraph domain [packages/element]
    Scene[Scene]
    Store[Store]
    ElementTypes[Element types]
  end
  subgraph foundation [foundation packages]
    Common[common]
    Math[math]
    FracIdx[fractional-indexing]
  end
  AppShell --> ExcalidrawComponent
  ExcalidrawComponent --> AppClass
  AppClass --> Scene
  AppClass --> Actions
  AppClass --> RendererMod
  Scene --> Store
  ElementTypes --> Common
  ElementTypes --> Math
  ElementTypes --> FracIdx
```

---

### 2. Data Flow (~100–150 lines)

**Goal:** Trace how user intent becomes persisted scene data and optional export.

**Primary path to document:**

```
Input (pointer / keyboard / UI / API)
  → ActionManager.executeAction / App pointer handlers
  → action.perform() → ActionResult
  → syncActionResult() in App.tsx
  → scene.replaceAllElements() + setState(appState)
  → componentDidUpdate → store.commit()
  → history.record() (when CaptureUpdateAction = IMMEDIATELY)
  → props.onChange / collab sync
  → render() → canvas components
```

**Key files:**

| Step                      | File                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Action contract           | [`packages/excalidraw/actions/types.ts`](packages/excalidraw/actions/types.ts) — `ActionResult`, `CaptureUpdateAction`                       |
| Action dispatch           | [`packages/excalidraw/actions/manager.tsx`](packages/excalidraw/actions/manager.tsx)                                                         |
| Result application        | [`packages/excalidraw/components/App.tsx`](packages/excalidraw/components/App.tsx) — `syncActionResult`, `updateScene`, `componentDidUpdate` |
| Public API path           | `updateScene()` — external embedders / collab                                                                                                |
| Scene mutation            | [`packages/element/src/Scene.ts`](packages/element/src/Scene.ts) — `replaceAllElements`, `triggerUpdate`                                     |
| Delta pipeline            | [`packages/element/src/store.ts`](packages/element/src/store.ts), [`packages/element/src/delta.ts`](packages/element/src/delta.ts)           |
| Export (read-only branch) | [`packages/excalidraw/scene/export.ts`](packages/excalidraw/scene/export.ts)                                                                 |

**Secondary path:** in-place drag via `scene.mutateElement()` → `triggerUpdate()` → `triggerRender()` without full action round-trip.

**Mermaid diagram — sequence for a typical edit:**

```mermaid
sequenceDiagram
  participant User
  participant ActionMgr as ActionManager
  participant Action as action.perform
  participant App as App.syncActionResult
  participant Scene
  participant Store
  participant History
  participant Canvas as StaticCanvas

  User->>ActionMgr: keyboard / UI
  ActionMgr->>Action: executeAction
  Action-->>App: ActionResult
  App->>Scene: replaceAllElements
  App->>App: setState appState
  App->>Store: commit on didUpdate
  Store->>History: durable increment
  App->>Canvas: render via sceneNonce
```

---

### 3. State Management (~100–150 lines)

**Goal:** Clarify the hybrid model — not “pure React state” or “pure Jotai.”

**Three layers to explain:**

| Layer                | Location                                                                                                                                          | Responsibility                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **AppState**         | [`packages/excalidraw/types.ts`](packages/excalidraw/types.ts), defaults in [`appState.ts`](packages/excalidraw/appState.ts), live on `App.state` | Tools, selection, viewport, UI dialogs, ephemeral drawing (`newElement`, `multiElement`) |
| **ObservedAppState** | subset in types — only fields in undo/sync                                                                                                        | `selectedElementIds`, `viewBackgroundColor`, `croppingElementId`, etc.                   |
| **Scene elements**   | [`packages/element/src/types.ts`](packages/element/src/types.ts), [`Scene.ts`](packages/element/src/Scene.ts)                                     | Ordered elements, maps, selection cache                                                  |
| **Store + History**  | [`store.ts`](packages/element/src/store.ts), [`history.ts`](packages/excalidraw/history.ts)                                                       | Snapshots, deltas, undo/redo stacks                                                      |

**Jotai (peripheral only):**

- Editor UI: [`packages/excalidraw/editor-jotai.ts`](packages/excalidraw/editor-jotai.ts) — color picker, TTD dialog, library cache
- App host: [`excalidraw-app/app-jotai.ts`](excalidraw-app/app-jotai.ts) — share dialog, collab errors

**CaptureUpdateAction semantics** (critical for undo behavior):

- `IMMEDIATELY` — record undo step
- `NEVER` — remote/init/undo itself
- `EVENTUALLY` — gesture in progress; finalized by `actionFinalize`

**Subscriptions:** [`AppStateObserver`](packages/excalidraw/components/AppStateObserver.ts) + [`useAppStateValue`](packages/excalidraw/hooks/useAppStateValue.ts) for React hooks consumers.

---

### 4. Rendering Pipeline (~120–180 lines)

**Goal:** Scene data → layered canvases → pixels.

**Canvas stack (bottom to top):**

1. [`StaticCanvas.tsx`](packages/excalidraw/components/canvases/StaticCanvas.tsx) — committed elements, grid, frames
2. [`NewElementCanvas.tsx`](packages/excalidraw/components/canvases/NewElementCanvas.tsx) — in-progress shape (avoids full static redraw)
3. [`InteractiveCanvas.tsx`](packages/excalidraw/components/canvases/InteractiveCanvas.tsx) — selection handles, snaps, collab cursors

**Render trigger chain:**

- `Scene.triggerUpdate()` bumps `sceneNonce` ([`Scene.ts`](packages/element/src/Scene.ts))
- [`Renderer.getRenderableElements()`](packages/excalidraw/scene/Renderer.ts) — viewport culling, `canvasNonce`
- React memo on canvas components; `useEffect` calls renderer functions

**Drawing pipeline:**

- [`staticScene.ts`](packages/excalidraw/renderer/staticScene.ts) → [`renderElement.ts`](packages/element/src/renderElement.ts)
- [`ShapeCache`](packages/element/src/shape.ts) + **rough.js** (`RoughCanvas` created in App.tsx)
- Per-element offscreen cache for live editing; direct draw when `isExporting: true`
- Interactive overlay: [`interactiveScene.ts`](packages/excalidraw/renderer/interactiveScene.ts) + [`AnimationController`](packages/excalidraw/renderer/animation.ts) RAF loop
- Throttling: `isRenderThrottlingEnabled()` in [`reactUtils.ts`](packages/excalidraw/reactUtils.ts) — RAF batching on React 18+

**Mermaid diagram — render layers:**

```mermaid
flowchart LR
  SceneData[Scene elements] --> Renderer[Renderer culling]
  Renderer --> StaticLayer[StaticCanvas]
  Renderer --> NewElLayer[NewElementCanvas]
  Renderer --> InteractiveLayer[InteractiveCanvas]
  StaticLayer --> renderElement[renderElement]
  renderElement --> ShapeCache[ShapeCache rough.js]
  renderElement --> Canvas2D[Canvas 2D pixels]
  InteractiveLayer --> interactiveScene[interactiveScene RAF]
```

**Export reuse:** PNG via `renderStaticScene(isExporting)`; SVG via [`staticSvgScene.ts`](packages/excalidraw/renderer/staticSvgScene.ts).

---

### 5. Package Dependencies (~80–120 lines)

**Goal:** Declared deps + runtime import graph (they differ in this repo).

**Build order** (from root [`package.json`](package.json) `build:packages`):

```
common → fractional-indexing → math → element → excalidraw
```

**Declared workspace dependencies:**

| Package                           | Depends on                                                                 |
| --------------------------------- | -------------------------------------------------------------------------- |
| `@excalidraw/fractional-indexing` | —                                                                          |
| `@excalidraw/common`              | tinycolor2                                                                 |
| `@excalidraw/math`                | common                                                                     |
| `@excalidraw/element`             | common, math, fractional-indexing                                          |
| `@excalidraw/excalidraw`          | common, element, math + roughjs, jotai, mermaid-to-excalidraw, …           |
| `@excalidraw/utils`               | roughjs, pako (no workspace deps in package.json)                          |
| `excalidraw-app`                  | react, firebase, socket.io, jotai — **no** `@excalidraw/*` in package.json |

**Important nuance for doc:** `excalidraw-app` resolves `@excalidraw/*` via TS/Vite path aliases ([`tsconfig.json`](tsconfig.json), [`excalidraw-app/vite.config.mts`](excalidraw-app/vite.config.mts)) pointing at **source**, not built `dist/`.

**Circular/type couplings to mention honestly:**

- `element` imports `@excalidraw/utils` and `@excalidraw/excalidraw/types` (not all in package.json)
- `utils` imports deeply from `excalidraw` export/scene modules
- `common` type-imports from `excalidraw/types`

**Mermaid diagram — package DAG:**

```mermaid
flowchart BT
  FracIdx[fractional-indexing]
  Common[common]
  Math[math]
  Element[element]
  ExcalidrawPkg[excalidraw]
  Utils[utils]
  App[excalidraw-app]
  Common --> Math
  Common --> Element
  Math --> Element
  FracIdx --> Element
  Common --> ExcalidrawPkg
  Math --> ExcalidrawPkg
  Element --> ExcalidrawPkg
  ExcalidrawPkg --> App
  Utils -.-> ExcalidrawPkg
  Utils -.-> Element
```

---

## Writing Guidelines

- Open with a 2–3 sentence overview of Excalidraw (collaborative whiteboard, canvas-based editor)
- Use **relative markdown links** to source files for traceability
- Keep prose concise; use tables and diagrams over long bullet lists
- Call out **Excalidraw-specific** patterns (action system, `CaptureUpdateAction`, layered canvases, `ShapeCache`) — avoid generic React tutorials
- Note `packages/utils` is both published helper and internally coupled — brownfield reality
- English is fine for technical doc (walkthrough is UA but CodeRabbit accepts factual content); match your PR language preference

---

## Verification Checklist (before PR)

- [ ] All 5 section headings present and substantive
- [ ] Line count 100–700
- [ ] At least 2–3 Mermaid blocks; render without syntax errors (no spaces in node IDs, quoted edge labels if needed)
- [ ] Every architectural claim traceable to a file read during research
- [ ] No copied content from external Excalidraw docs (not in repo)
- [ ] Commands mentioned (`yarn start`, `yarn build:packages`, `yarn test`) match root [`package.json`](package.json)
- [ ] `.cursorignore` already done; Memory Bank files optional but strengthen Task 1 score

---

## Suggested Implementation Order

1. Create `docs/technical/` directory
2. Draft **Package Dependencies** first (fastest to verify from `package.json` files)
3. Draft **High-level Architecture** with system diagram
4. Deep-read `App.tsx` sections for **State Management** and **Data Flow**
5. Deep-read canvas/renderer files for **Rendering Pipeline**
6. Add cross-links between sections (e.g. Data Flow references Store; Rendering references Scene nonce)
7. Final pass: trim to ≤700 lines, verify Mermaid, spell-check

**Estimated effort:** 45–90 minutes aligned with Task 1 timing in walkthrough.
