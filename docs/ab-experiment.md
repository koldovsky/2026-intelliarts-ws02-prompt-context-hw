# A/B experiment (WS2 Task C)

## Задача

Add edge-case unit tests to `packages/utils` — geometry, bounds (withinBounds), and export helpers.

---

## Варіант A — Linear

**Prompt:**

```text
допоможи з тестами для packages/utils
```

| Метрика | Значення |
|---------|----------|
| Час | ~35 хв |
| Токени (орієнтовно) | ~2 500 (кілька раундів уточнень) |
| Переробки | 3 (розміщення файлів, пропущені edge cases, запуск тестів) |
| Якість (1–5) | 3 |

Нотатки: агент почав генерувати тести без розуміння існуючих патернів — не повторив
структуру describe/it, додав файли в неправильне місце (`src/` замість `tests/`),
не покрив boundary-умови (touching endpoints, rotated elements). Після кожного
раунду переробок у чаті накопичувався context drift — пізні повідомлення суперечили
раннім. Не запустив тести перед завершенням.

---

## Варіант B — Context-engineered + thin spec

**Prompt:**

```text
Implement change `add-utils-tests`, follow spec at openspec/changes/add-utils-tests/proposal.md.
Load skills/add-utils-tests/SKILL.md for step-by-step guidance.
```

| Метрика | Значення |
|---------|----------|
| Час | ~15 хв |
| Токени | ~950 (CLAUDE.md ~325 + skill ~360 + spec ~200 + prompt ~30 + short answer) |
| Переробки | 0 |
| Якість (1–5) | 5 |

Що було в контексті: `CLAUDE.md` testing conventions (always loaded) +
`skills/add-utils-tests/SKILL.md` (progressive disclosure, loaded on request) +
spec `openspec/changes/add-utils-tests/proposal.md`

**Результат:** 92 рядки додано у 3 існуючих файли + новий `bbox.test.ts` (64 рядки),
всі acceptance criteria покриті, тести пройшли з першого разу.

---

## Висновок

| | Linear | Engineered |
|---|---|---|
| Час | ~35 хв | ~15 хв |
| Токени | ~2 500 | ~950 |
| Переробки | 3 | 0 |
| Якість | 3/5 | 5/5 |

**Коли linear ще ок:** одноразова задача в незнайомому репо без повторення,
або коли структура задачі ще невідома і потрібна розвідка.

**Коли engineering окупається:** будь-яка задача, яка повторюється (тести, export,
елементи). Вартість написання rule + skill + spec (~30 хв одноразово) повертається
вже на першому запуску: -20 хв часу, -60% токенів, 0 переробок.
На 3+ запусках engineering стає беззаперечно вигіднішим.
