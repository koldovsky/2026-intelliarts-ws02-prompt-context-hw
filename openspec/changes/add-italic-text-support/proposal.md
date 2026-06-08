## Why

Excalidraw text elements support font family, size, and alignment, but not italic styling ([issue #11404](https://github.com/excalidraw/excalidraw/issues/11404)). Users creating academic figures, flowcharts, and technical diagrams cannot emphasize keywords or follow typographic conventions without exporting and editing elsewhere. This is a commonly expected text-formatting capability in drawing tools.

## What Changes

- Add an element-level `fontStyle` property (`"normal" | "italic"`) to text elements, defaulting to `"normal"` for backward compatibility.
- Extend the text properties panel with an Italic toggle (alongside existing font family, size, and alignment controls).
- Add **Ctrl+I** / **Cmd+I** keyboard shortcut to toggle italic on selected text elements (and as the current item style for new text).
- Propagate italic through the full text pipeline: WYSIWYG editor, canvas rendering, SVG export, text measurement, and font loading/subsetting.
- Register italic `@font-face` variants where available (e.g. Nunito, Helvetica/Liberation Sans); fall back to browser-synthesized oblique for hand-drawn fonts without dedicated italic files.
- Persist `fontStyle` in scene JSON; existing scenes load unchanged with `fontStyle: "normal"`.

## Capabilities

### New Capabilities

- `text-italic-style`: Italic text formatting for Excalidraw text elements — data model, UI toggle, keyboard shortcut, rendering, export, and serialization.

### Modified Capabilities

<!-- No existing specs in openspec/specs/ -->

## Impact

- **Domain layer**: `packages/element` — `ExcalidrawTextElement` type, `newTextElement`, text measurement, canvas rendering (`renderElement.ts`), transform/resize logic.
- **Common utilities**: `packages/common` — `getFontString` must include `fontStyle`; font metadata may need italic metrics or synthetic-italic flag per family.
- **Core library**: `packages/excalidraw` — new action (`actionChangeFontStyle`), properties panel UI (`Actions.tsx`), WYSIWYG textarea styling (`textWysiwyg.tsx`), SVG export (`staticSvgScene.ts`), app state (`currentItemFontStyle`), keyboard bindings, localization strings.
- **Fonts**: `packages/excalidraw/fonts/` — register italic font-face descriptors for families that ship italic WOFF2 files; document synthetic-italic behavior for hand-drawn fonts (Excalifont, Virgil, Comic Shanns, etc.).
- **Tests**: element creation, action properties, rendering/export snapshots, keyboard shortcut tests, migration/restore of legacy scenes without `fontStyle`.
- **Breaking changes**: None. New optional property with safe default.
