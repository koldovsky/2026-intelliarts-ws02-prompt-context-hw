# Context layer (WS2 Task B)

## Що додано

### Rule

- Path: `CLAUDE.md` — section "Testing conventions"
- Що кодифікує: п'ять правил для будь-якої задачі з тестами:
  - Дотримуватись existing describe/it patterns з `packages/<pkg>/tests/`
  - Запускати `yarn test:app <package> --watch=false` перед завершенням
  - Нові тест-файли — тільки в `packages/<pkg>/tests/`, не поряд із source
  - Не редагувати production-код без пояснення
  - Посилання на skill для покрокового керівництва

**Повторювана потреба:** до цього правила кожен prompt для тестів містив ті самі
constraints вручну («follow existing patterns», «run tests before finishing»).
Тепер агент бачить їх автоматично з контексту.

### Skill (progressive disclosure)

- Path: `skills/add-utils-tests/SKILL.md`
- Trigger / коли підвантажується: лише при явному запиті (`load skills/add-utils-tests/SKILL.md`) — НЕ в кожному чаті
- Містить: 6-крокова послідовність (read source → check patterns → write tests → edge cases → run → self-check) + reference-таблиця наявних тест-файлів

**Чому progressive disclosure:** покроковий guide (~360 токенів) потрібен лише
для utils-тест задач. Завантажувати в кожному чаті — марна трата контексту.

## Token impact

| Сценарій | Before | After | Notes |
|----------|--------|-------|-------|
| `CLAUDE.md` baseline | ~190 tok | ~325 tok | +135 tok — разова вартість |
| Skill (on-demand) | 0 tok | ~360 tok | завантажується тільки при потребі |
| Типовий test-task prompt (ручні constraints) | ~200 tok | ~30 tok | **−170 tok за задачу** |

Правило додає 135 токенів до always-loaded контексту один раз,
але економить ~170 токенів ручних constraints у кожному test-prompt.
Окупається після першої задачі.

## Що кожен шар економить

| Шар | Економить |
|-----|-----------|
| Rule у `CLAUDE.md` | Повторне введення «follow patterns / run tests» у кожен prompt |
| Skill `SKILL.md` | Повторне відтворення 6-кроку та reference-списку файлів у кожній сесії |
| Prompt artifact `prompts/add-utils-tests.md` | Написання повного structured prompt з нуля |

## Bonus: code-graph MCP

- Tool: **CodeGraphContext** (`pip install codegraphcontext`)
- MCP registered: `~/.claude/settings.json` → `"codegraphcontext": { "command": "codegraphcontext", "args": ["mcp", "start"] }`
- Repo indexed: `codegraphcontext index .` (`.cgcignore` excludes node_modules, dist, build)

### Structural query — callers of `getBoundTextElement`

```bash
codegraphcontext analyze callers getBoundTextElement
```

**Result: 20 callers** across rendering, resize, selection, frame management, and hit-testing:

| Caller | Area |
|--------|------|
| `renderElement`, `generateElementCanvas`, `drawElementFromCanvas` | Rendering pipeline |
| `resizeSingleElement`, `resizeMultipleElements`, `rotateMultipleElements` | Transform actions |
| `getElementsWithinSelection`, `hitElementBoundText` | Hit-testing / selection |
| `addElementsToFrame`, `removeElementsFromFrame`, `addToElementsMap` | Frame management |
| `duplicateElements`, `validateFractionalIndices` | Element lifecycle |

**Impact:** any change to `getBoundTextElement`'s return shape or null-handling would ripple into all 20 sites — rendering, transforms, and selection all in one shot. This would take minutes of `grep` + manual tracing to discover; the graph query took 2 seconds.

### vs semantic search / @codebase

| | `@codebase` / semantic search | CodeGraphContext |
|---|---|---|
| Query type | "find files related to text elements" | exact call-graph: who calls X |
| Precision | returns related files, may miss indirect callers | exhaustive — all direct callers |
| Use case | exploration, unclear terminology | impact analysis before refactor |
