# System Patterns

The editor's architecture rests on four pillars: **element system** (the data), **appState** (the UI/session state), **action system** (how changes are produced), and **canvas rendering** (how it all gets drawn). The orchestrator wiring them together is `packages/excalidraw/components/App.tsx` — a single large React class component that owns the canonical state, the `Scene`, the `ActionManager`, and the pointer/keyboard event handlers.

---

## 1. Element system (`packages/element/`)

**Elements are plain serializable data, not class instances.** Every shape is an object conforming to a discriminated union `ExcalidrawElement` (`packages/element/src/types.ts`), keyed by `type`: `rectangle | diamond | ellipse | text | line | arrow | freedraw | image | frame | magicframe | iframe | embeddable` (plus the internal `selection`).

All elements share `_ExcalidrawElementBase`:
- Geometry/style: `x, y, width, height, angle (Radians), strokeColor, backgroundColor, fillStyle, strokeWidth, strokeStyle, roundness, roughness, opacity`.
- Identity & ordering: `id`, `groupIds`, `frameId`, `boundElements`, `link`, `locked`.
- **Determinism**: `seed` — fixed random seed so the roughjs shape never changes across renders.
- **Collaboration/reconciliation**: `version` (incremented per change), `versionNonce` (random tiebreaker), `index` (fractional index string kept in sync with array order), `isDeleted`, `updated`.

Key type refinements: `Ordered<T>` (guaranteed `index`), `NonDeleted<T>`, `OrderedExcalidrawElement`. Bindable elements (shapes + text) can have arrows bound to them; text can be a free element or bound into a container (`ExcalidrawTextElementWithContainer`).

**Mutation is centralized, never in-place ad hoc.** Create via `newElement*` (`newElement.ts`), change via `mutateElement` (`mutateElement.ts`) — which bumps `version`/`versionNonce`/`updated` and notifies the scene. Geometry lives in dedicated modules: `bounds.ts`, `collision.ts`, `resizeElements.ts`, `binding.ts` (arrow↔shape binding), `linearElementEditor.ts` (multi-point line/arrow editing), `zindex.ts` + `fractionalIndex.ts` (ordering).

**`Scene` (`packages/element/src/Scene.ts`)** is the in-memory element store. It holds the element array + derived maps (`getNonDeletedElements()`, `getNonDeletedElementsMap()`, `getElementsMapIncludingDeleted()`), maintains frames, and exposes a **callback/observer** mechanism (`onUpdate` / a `Set<SceneStateCallback>`) so renderers re-draw when elements change. The element array order is the canonical z-order, kept consistent with each element's fractional `index`.

---

## 2. AppState (`packages/excalidraw/appState.ts`, type in `types.ts`)

**`AppState` is the non-element UI/session state** — everything that isn't a persisted shape. `getDefaultAppState()` is the single source of defaults. It holds:
- **Active tool & in-progress drawing**: `activeTool`, `newElement` (element currently being drawn), `editingTextElement`, `editingGroupId`, `cursorButton`, `penMode`.
- **Current item style** (`currentItem*`): the style a newly drawn element will inherit — stroke/background color, fill style, font family/size, roughness, arrowheads, roundness, etc.
- **Selection & interaction**: selected element ids, `selectedElementsAreBeingDragged`, `frameToHighlight`, `activeEmbeddable`.
- **Viewport**: `scrollX, scrollY, zoom, offsetTop, offsetLeft, width, height` — the camera, used to map scene ↔ screen coordinates.
- **Editor chrome & modes**: `theme`, `gridSize/gridStep`, `viewModeEnabled`, `zenModeEnabled`, panels open, export options, collaborators map.

AppState splits into narrower views for rendering and to avoid over-rendering: `UIAppState`, `InteractiveCanvasAppState`, `StaticCanvasAppState` (`types.ts`). The canonical instance lives on `App.tsx`'s component state; cross-cutting/atomized pieces use Jotai (`editor-jotai.ts`). **Elements and appState are deliberately separate stores** — elements persist & sync, appState is mostly per-session.

---

## 3. Action system (`packages/excalidraw/actions/`)

A **command pattern** that funnels every state change through a uniform, registerable, undoable unit.

- **`Action`** (`actions/types.ts`): an object with a `name` (from the big `ActionName` union — `copy`, `undo`, `changeStrokeColor`, `duplicateSelection`, `deleteSelectedElements`, …), an optional keyboard test, an optional `PanelComponent` (the React UI for it, e.g. a color picker in the properties panel), `predicate`/`trackEvent`, etc.
- **`perform(elements, appState, formData, app)`** is the heart: a **pure-ish reducer** returning an `ActionResult` `{ elements?, appState?, files?, captureUpdate }` (or `false` to cancel). It does not mutate React state directly — it returns the next slice.
- **`captureUpdate: CaptureUpdateActionType`** tells the history/store whether and how this change is recorded for undo/redo (e.g. captured immediately, eventually, or never).
- **`ActionManager`** (`actions/manager.tsx`) registers actions, resolves them (sync or `Promise`), runs `trackAction` analytics, applies the result via an `updater`, and renders an action's `PanelComponent`. Actions are triggered from the UI, **keyboard** shortcuts, **context menu**, the public **API**, or the **command palette** (`ActionSource`).

This is why undo/redo, the properties panel, the menus, and shortcuts all stay consistent: they're all just different `ActionSource`s invoking the same actions. History (`history.ts`) + the element `store.ts` consume `captureUpdate` to snapshot changes.

---

## 4. Canvas rendering (`packages/excalidraw/renderer/` + `scene/` + `components/canvases/`)

**Layered HTML canvases, not one.** The editor stacks separate `<canvas>` elements (`components/canvases/`):
- **`StaticCanvas`** — the committed scene: all elements, grid, frames. Repainted only when elements/viewport change.
- **`InteractiveCanvas`** — transient overlay: selection boxes, transform/resize handles, remote collaborator cursors & selections, snap lines. Repainted on every interaction tick without touching the static layer.
- **`NewElementCanvas`** — the element currently being drawn (`appState.newElement`), so in-progress drawing doesn't force a full static repaint.

This separation keeps frequent interaction redraws cheap.

**Render pipeline**:
1. `scene/Renderer.ts` computes the **renderable, in-viewport subset** of elements (`getRenderableElements`) from elements + viewport appState, with `memoize` to skip recompute when inputs are unchanged, and culls elements outside the viewport (`isElementInViewport`).
2. `renderer/staticScene.ts` (`renderStaticScene`, RAF-throttled via `throttleRAF`) draws that subset: applies zoom/scroll transform, grid, dark-mode filter, frame clipping, then per element calls **`renderElement`** (`packages/element/src/renderElement.ts`), which uses **roughjs** + the cached seeded `shape` (`shape.ts`) to draw the hand-drawn geometry. Bound text, links, and embeddable placeholders are drawn on top.
3. `renderer/interactiveScene.ts` draws handles/selection/remote cursors on the interactive layer.
4. `renderer/staticSvgScene.ts` is the parallel path for **SVG export** (`scene/export.ts`), reusing the same shape data so exports match the on-screen look.

**Coordinate model**: scene coordinates are world-space; screen position = `(scene - scroll) * zoom + offset`. Helpers in `scene/` (`scroll.ts`, `zoom.ts`, `scrollbars.ts`) and `common` handle the mapping. Canvases are sized to `devicePixelRatio` for crisp output (`renderer/helpers.ts` → `bootstrapCanvas`, `getNormalizedCanvasDimensions`).

**Re-render trigger**: `Scene.onUpdate` callbacks + appState changes drive `App`'s render loop, which calls the throttled scene renderers. roughjs output is deterministic because each element's `seed` is fixed, so a repaint reproduces the identical sketchy stroke.

---

## How the pillars connect (one edit's life)
1. User drags a shape → `App.tsx` pointer handler updates `appState.newElement` / calls `mutateElement`.
2. `mutateElement` bumps element `version`/`versionNonce`/`updated` and fires `Scene.onUpdate`.
3. A discrete change (e.g. finishing the shape, changing a color) goes through an **Action** → `ActionManager` applies the `ActionResult` and `captureUpdate` records it for undo.
4. `Renderer` recomputes the visible subset; `renderStaticScene` / `renderInteractiveScene` repaint the relevant canvas layers via roughjs.
5. Element changes get persisted/synced; appState stays per-session.
