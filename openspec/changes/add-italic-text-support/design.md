## Context

Excalidraw text elements (`ExcalidrawTextElement` in `packages/element/src/types.ts`) currently expose `fontFamily`, `fontSize`, `textAlign`, `verticalAlign`, and `lineHeight`. There is no font-style property. Rendering uses `getFontString()` in `packages/common/src/utils.ts`, which produces a CSS font shorthand of `${fontSize}px ${fontFamily}` with no style component.

Font registration (`packages/excalidraw/fonts/Fonts.ts`) loads only `style: "normal"` faces. Hand-drawn fonts (Excalifont, Virgil, Comic Shanns) ship Regular WOFF2 subsets only. System/proportional fonts (Nunito, Helvetica, Liberation Sans) may have italic variants available from Google Fonts or system sources.

Text formatting UI lives in `packages/excalidraw/actions/actionProperties.tsx` (font family via `FontPicker`, font size, text alignment) and is surfaced through `packages/excalidraw/components/Actions.tsx`. The WYSIWYG editor in `packages/excalidraw/wysiwyg/textWysiwyg.tsx` mirrors element font via inline styles. Canvas rendering is in `packages/element/src/renderElement.ts`; SVG export in `packages/excalidraw/renderer/staticSvgScene.ts`.

This change addresses [GitHub issue #11404](https://github.com/excalidraw/excalidraw/issues/11404).

## Goals / Non-Goals

**Goals:**

- Add element-level italic support via a `fontStyle: "normal" | "italic"` property.
- Provide UI toggle and Ctrl/Cmd+I shortcut consistent with existing text property actions.
- Render italic consistently in editor, canvas, SVG/PNG export, and text measurement.
- Backward-compatible serialization with default `"normal"`.
- Load real italic font files where available; use CSS synthetic italic elsewhere.

**Non-Goals:**

- Inline/mixed rich text within a single text element (e.g. bold+italic spans inside one string).
- Bold text formatting (separate future feature).
- Custom per-font italic angle or oblique degree configuration.
- Redesigning the font picker or adding italic as a separate font family entry.

## Decisions

### 1. Element-level `fontStyle` property (not inline markup)

**Decision:** Add `fontStyle: "normal" | "italic"` on `ExcalidrawTextElement`, mirroring how `textAlign` works today.

**Rationale:** Matches Excalidraw's flat element model. Inline rich text would require a new text AST, WYSIWYG rewrite, and export changes — far beyond issue scope.

**Alternatives considered:**
- *Markdown-like syntax in text (`*italic*`) — rejected: invisible to users, breaks copy/paste, inconsistent with current UX.
- *Separate italic font family entries — rejected: duplicates picker, doesn't compose with existing families.

### 2. Extend `getFontString` to include font-style

**Decision:** Change signature to accept optional `fontStyle` and produce CSS font shorthand: `italic 20px Excalifont, ...` or `20px Excalifont, ...` for normal.

**Rationale:** Single source of truth used by measurement (`measureText`), canvas (`renderElement.ts`), WYSIWYG, and drag/resize code paths. All call sites pass the element's `fontStyle`.

**Implementation note:** Update all ~15 call sites that invoke `getFontString({ fontSize, fontFamily })` to also pass `fontStyle`.

### 3. App state: `currentItemFontStyle`

**Decision:** Add `currentItemFontStyle: "normal" | "italic"` to `AppState`, default `"normal"`. Wire through `newTextElement` creation in `App.tsx` and style-copy actions.

**Rationale:** Follows existing pattern for `currentItemFontFamily`, `currentItemFontSize`, `currentItemTextAlign`.

### 4. Action: `actionChangeFontStyle`

**Decision:** Register a new action in `actionProperties.tsx` following `actionChangeTextAlign` / font-size action patterns. Use `changeProperty` helper to mutate selected text elements. Bind Ctrl/Cmd+I via `keyTest`.

**Rationale:** Consistent with action architecture; integrates with undo/redo and multi-selection.

**UI:** Add an Italic button (icon: slanted "I" or existing icon set equivalent) in the text section of `Actions.tsx`, next to alignment controls. Show mixed state when selection values differ (same pattern as stroke style toggles).

### 5. Font loading strategy: real italic where available, synthetic otherwise

**Decision:**

| Font family | Italic strategy |
|-------------|-----------------|
| Nunito | Add italic WOFF2 subsets with `style: "italic"` descriptors |
| Helvetica / Liberation Sans | Register italic system/local faces or use CSS `font-style: italic` on system stack |
| Excalifont, Virgil, Comic Shanns, Cascadia, Lilita One | No italic WOFF2; apply `font-style: italic` in CSS (browser oblique) |

**Rationale:** Hand-drawn fonts have no italic glyph sets. Shipping synthetic italic avoids blocking the feature. Nunito (a common UI font) benefits from real italic files for quality.

**Font subsetting:** Extend `Fonts.getFontFacesForElements` to request italic faces when any element has `fontStyle: "italic"`. Update `ExcalidrawFontFace.toCSS` to emit `font-style: italic` in `@font-face` blocks.

### 6. SVG export: set `font-style` attribute

**Decision:** In `staticSvgScene.ts`, add `font-style="italic"` on `<text>` nodes when `element.fontStyle === "italic"`.

**Rationale:** SVG viewers respect `font-style`; matches canvas rendering.

### 7. Text measurement and layout

**Decision:** Pass italic `fontString` to `measureText` / `measureTextDimensions`. Re-run dimension adjustment in `newElement.ts` / `textElement.ts` when `fontStyle` changes.

**Rationale:** Italic glyphs are often slightly wider; incorrect measurement causes clipping or misaligned bound text.

**Vertical offset:** Reuse existing `getVerticalOffset` metrics initially. Italic ascender/descender differences are negligible for Excalidraw's hand-drawn fonts; revisit if visual QA shows misalignment.

### 8. Serialization and restore

**Decision:** Include `fontStyle` in element JSON. On restore, default missing `fontStyle` to `"normal"` in element normalization (same pattern as other optional text props).

**Rationale:** Zero breaking change for existing `.excalidraw` files.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Synthetic italic on hand-drawn fonts looks unnatural | Document limitation; real italic files can be added per-family later without API change |
| Italic text wider → bound-container overflow | Re-measure on `fontStyle` change; existing auto-resize path handles dimension updates |
| Font subsetting cache keyed without style | Include `fontStyle` in font cache key / face selection logic in `Fonts.ts` |
| Ctrl+I conflicts with browser "Inspect" (Chrome DevTools) | Only bind when canvas focused / text selected, matching existing shortcut guard patterns in `actionProperties.tsx` |
| Increased bundle size from italic WOFF2 files | Subset italic files per unicode range (same as regular Nunito); only load on demand |
| Export fidelity on server-side (node canvas) | Ensure `registerFont` in export path includes italic variants where used |

## Migration Plan

1. Ship behind no feature flag — property defaults to `"normal"`, fully backward compatible.
2. No database migration needed (client-side JSON).
3. Rollback: remove UI/action; orphaned `fontStyle` in saved files is harmless (ignored if code reverted, or rendered if code kept).

## Open Questions

1. **Icon asset:** Confirm an Italic icon exists in Excalidraw's icon set or add one to `@excalidraw/common` icons.
2. **Nunito italic files:** Source italic WOFF2 subsets from Google Fonts using the same subsetting pipeline as regular Nunito.
3. **Bound text on shapes:** Verify italic toggle works when text is bound to containers (rectangles, arrows) — should follow existing `changeProperty` + `updateBoundText` flow.
4. **Collaboration sync:** Confirm `fontStyle` propagates through Firebase/collab delta encoding without schema changes (likely automatic if added to element type).
