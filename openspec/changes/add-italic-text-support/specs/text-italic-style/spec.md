## ADDED Requirements

### Requirement: Text elements store font style

The system SHALL store a `fontStyle` property on each text element with allowed values `"normal"` and `"italic"`. New text elements MUST default to `"normal"`. Scenes loaded without `fontStyle` on existing text elements MUST treat missing values as `"normal"`.

#### Scenario: New text element defaults to normal

- **WHEN** a user creates a new text element
- **THEN** the element's `fontStyle` is `"normal"`

#### Scenario: Legacy scene migration

- **WHEN** a scene file containing text elements without a `fontStyle` property is loaded
- **THEN** those text elements render with normal (non-italic) styling

### Requirement: Italic toggle in text properties panel

The system SHALL provide an Italic toggle in the text properties panel when one or more text elements are selected. The toggle MUST reflect the current selection state (on when all selected text elements are italic, off when all are normal, indeterminate/mixed when selection differs).

#### Scenario: Toggle italic on selected text

- **WHEN** the user selects a text element and activates the Italic toggle
- **THEN** the selected text element's `fontStyle` becomes `"italic"` and the text renders in italic on canvas

#### Scenario: Toggle italic off

- **WHEN** the user deactivates the Italic toggle on italic text
- **THEN** the text element's `fontStyle` becomes `"normal"` and the text renders without italic styling

#### Scenario: Mixed selection shows indeterminate state

- **WHEN** the user selects text elements with mixed `fontStyle` values
- **THEN** the Italic toggle displays a mixed/indeterminate state until the user sets a uniform value

### Requirement: Keyboard shortcut toggles italic

The system SHALL bind **Ctrl+I** (Windows/Linux) and **Cmd+I** (macOS) to toggle italic on selected text elements. When no text is selected, the shortcut MUST update `currentItemFontStyle` for subsequently created text. The shortcut MUST NOT fire while the user is typing in a native text input outside the canvas editor.

#### Scenario: Toggle italic via keyboard on selection

- **WHEN** one or more text elements are selected and the user presses Ctrl+I or Cmd+I
- **THEN** each selected text element toggles between `"normal"` and `"italic"`

#### Scenario: Set style for new text via keyboard

- **WHEN** no text element is selected and the user presses Ctrl+I or Cmd+I
- **THEN** `currentItemFontStyle` toggles and the next text element created uses that style

### Requirement: Italic renders consistently across output paths

The system MUST render italic text consistently in the WYSIWYG editor, static canvas, SVG export, and PNG export. Text bounding-box measurement MUST account for italic font metrics so auto-resize and container-bound text layout remain correct.

#### Scenario: WYSIWYG editor shows italic while editing

- **WHEN** the user edits a text element with `fontStyle: "italic"`
- **THEN** the in-place textarea displays italic text matching the canvas appearance

#### Scenario: Canvas renders italic text

- **WHEN** a text element with `fontStyle: "italic"` is drawn on the static canvas
- **THEN** the rendered glyphs appear in italic/oblique style

#### Scenario: SVG export preserves italic

- **WHEN** the user exports a scene containing italic text to SVG
- **THEN** exported `<text>` nodes include `font-style="italic"` (or equivalent) and visually match the canvas

#### Scenario: Text measurement uses italic metrics

- **WHEN** a text element's content or `fontStyle` changes
- **THEN** width and height are recalculated using italic font metrics so bounding boxes fit the rendered text

### Requirement: Font loading supports italic variants

The font subsystem MUST load italic `@font-face` variants for font families that provide italic WOFF2 files. For font families without dedicated italic files (hand-drawn fonts), the system MUST apply CSS `font-style: italic` and rely on browser-synthesized oblique rendering.

#### Scenario: Nunito italic uses dedicated font file

- **WHEN** text uses `fontFamily: Nunito` and `fontStyle: "italic"`
- **THEN** the system loads and applies the Nunito italic font face where available

#### Scenario: Hand-drawn font uses synthetic italic

- **WHEN** text uses a hand-drawn font family (e.g. Excalifont) without an italic WOFF2 variant and `fontStyle: "italic"`
- **THEN** the system applies `font-style: italic` via CSS and renders browser-synthesized oblique text

### Requirement: Italic style persists in scene serialization

The system MUST include `fontStyle` when serializing text elements to JSON and MUST restore it on deserialization. Copy/paste and duplicate operations MUST preserve `fontStyle`.

#### Scenario: Save and reload preserves italic

- **WHEN** a scene with italic text is saved and reloaded
- **THEN** italic text elements retain `fontStyle: "italic"`

#### Scenario: Copy paste preserves italic

- **WHEN** the user copies an italic text element and pastes it
- **THEN** the pasted element retains `fontStyle: "italic"`
