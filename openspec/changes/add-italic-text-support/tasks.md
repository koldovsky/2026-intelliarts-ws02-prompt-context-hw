## 1. Data Model & Utilities

- [ ] 1.1 Add `fontStyle: "normal" | "italic"` to `ExcalidrawTextElement` in `packages/element/src/types.ts` with JSDoc
- [ ] 1.2 Default `fontStyle: "normal"` in `newTextElement()` (`packages/element/src/newElement.ts`) and element restore/normalization
- [ ] 1.3 Extend `getFontString()` in `packages/common/src/utils.ts` to accept `fontStyle` and emit CSS font shorthand (`italic 20px Family` vs `20px Family`)
- [ ] 1.4 Update all `getFontString({ fontSize, fontFamily })` call sites in `packages/element/` and `packages/excalidraw/` to pass `fontStyle` from the element

## 2. App State & Actions

- [ ] 2.1 Add `currentItemFontStyle: "normal" | "italic"` to `AppState` with default `"normal"` in `packages/excalidraw/appState.ts`
- [ ] 2.2 Wire `currentItemFontStyle` into text creation in `packages/excalidraw/components/App.tsx` (`handleTextWysiwyg` / `newTextElement` call)
- [ ] 2.3 Implement `actionChangeFontStyle` in `packages/excalidraw/actions/actionProperties.tsx` using `changeProperty` for selected text elements
- [ ] 2.4 Register Ctrl+I / Cmd+I keyboard shortcut on `actionChangeFontStyle` with canvas-focus guard
- [ ] 2.5 Export and register the action in the actions index so it appears in the properties panel

## 3. UI

- [ ] 3.1 Add Italic toggle button to text properties section in `packages/excalidraw/components/Actions.tsx` (desktop and mobile toolbars)
- [ ] 3.2 Handle mixed selection state (some italic, some normal) on the toggle
- [ ] 3.3 Add localization key `labels.italic` to `packages/excalidraw/locales/en.json` (and fallback via English)
- [ ] 3.4 Add or reuse an Italic icon in the icon set

## 4. Rendering & WYSIWYG

- [ ] 4.1 Apply `fontStyle` in WYSIWYG textarea inline styles (`packages/excalidraw/wysiwyg/textWysiwyg.tsx`)
- [ ] 4.2 Apply italic font string in canvas text rendering (`packages/element/src/renderElement.ts`)
- [ ] 4.3 Set `font-style="italic"` on SVG `<text>` nodes in `packages/excalidraw/renderer/staticSvgScene.ts`
- [ ] 4.4 Re-measure text dimensions when `fontStyle` changes (`packages/element/src/textElement.ts`, bound-text update paths)

## 5. Font Loading

- [ ] 5.1 Add Nunito italic WOFF2 font-face descriptors with `style: "italic"` in `packages/excalidraw/fonts/Nunito/index.ts`
- [ ] 5.2 Update `Fonts.getFontFacesForElements()` to select italic faces when elements have `fontStyle: "italic"`
- [ ] 5.3 Update `ExcalidrawFontFace.toCSS()` to include `font-style: italic` in exported `@font-face` rules when applicable
- [ ] 5.4 Verify hand-drawn fonts (Excalifont, Virgil, etc.) render acceptable synthetic italic via CSS `font-style: italic`

## 6. Serialization & Clipboard

- [ ] 6.1 Ensure `fontStyle` is included in element JSON serialization (verify `packages/element` export paths)
- [ ] 6.2 Verify copy/paste and duplicate preserve `fontStyle`
- [ ] 6.3 Verify style picker / "copy styles" actions propagate `fontStyle` if applicable

## 7. Tests

- [ ] 7.1 Unit test: `getFontString` with `fontStyle: "italic"` produces correct CSS string
- [ ] 7.2 Action test: toggling italic on selected text updates element and app state (`actionProperties.test.tsx`)
- [ ] 7.3 Keyboard shortcut test: Ctrl+I toggles italic on selected text
- [ ] 7.4 Regression test: legacy scene without `fontStyle` loads with normal styling
- [ ] 7.5 Snapshot or integration test: SVG export includes `font-style="italic"` for italic text
- [ ] 7.6 Update any affected render/export snapshot tests

## 8. Manual QA

- [ ] 8.1 Create italic text with Excalifont and Nunito; verify canvas, WYSIWYG, and export match
- [ ] 8.2 Toggle italic on bound text (rectangle label, arrow label); verify container layout
- [ ] 8.3 Save/reload scene; confirm italic persists
- [ ] 8.4 Verify Ctrl+I does not fire when typing in external inputs or URL bar
