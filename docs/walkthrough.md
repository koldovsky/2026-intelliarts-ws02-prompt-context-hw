# WS2 — Практичне завдання (Excalidraw snapshot)

Покрокова інструкція до домашнього завдання воркшопу **Промптинг, context
engineering, SDD і верифікація** (Intelliarts, 09.06.2026). На ~2–3 год.

> **Відмінність від WS1:** фокус на **prompt-артефактах**, context layer і
> **verification** — не повний OpenSpec archive-цикл. Якщо ви вже зробили WS1 на
> цьому форку, продовжуйте в тому ж clone; якщо ні — клонуйте WS2 fork нижче.

## 0. Setup (~5 хв)

```bash
gh repo fork koldovsky/2026-intelliarts-ws02-prompt-context-hw --clone
cd 2026-intelliarts-ws02-prompt-context-hw
git checkout -b ws02/<github-username>
```

**Prerequisites:** Cursor / Claude Code · Node 22+ · WS1 термінологія (Memory Bank,
OpenSpec — оглядово).

---

## Task A — Prompt artifact (~30 хв)

1. Оберіть **реальну слабку задачу** (напр. «допоможи з тестами для файлу X»).
2. Перетворіть у `prompts/<task>.md` за шаблоном [`prompts/_template.md`](../prompts/_template.md).
3. Додайте **два production-варіанти**:
   - **GPT-5.5** — markdown: Role, Goal, Success criteria, Constraints, Output, Stop rules
   - **Anthropic** — XML: `<instructions>`, `<context>`, `<constraints>`, `<output_format>`
4. Запишіть, який варіант краще для вашого основного інструменту.

**Verification:** CodeRabbit перевіряє структуру в `prompts/`.

---

## Task B — Context layer (~30 хв)

1. **Правило:** покращіть `AGENTS.md` або додайте `.cursor/rules/*.mdc` — одна
   повторювана потреба команди (тести, елементи, експорт).
2. **Skill:** progressive disclosure — важкий контекст у `.claude/skills/` або
   `.cursor/skills/`, не в кожному чаті.
3. Зафіксуйте в `docs/context-layer.md`: що додали, token before/after (або /cost).

**Bonus (опц.):** підключіть code-graph MCP ([CodeGraphContext](https://github.com/CodeGraphContext/CodeGraphContext),
[codebase-memory-mcp](https://github.com/habbaba/codebase-memory-mcp), або [Synapps](https://github.com/SynappsCodeComprehension/synapps)),
проіндексуйте репо, зробіть один structural query (callers / impact) і опишіть у тому ж файлі.

---

## Task C — A/B experiment (~30 хв)

Одна й та сама **маленька** задача двома способами:

| Підхід | Що це |
|--------|--------|
| **A — Linear** | Довгий чат без rules/skills/spec |
| **B — Engineered** | Rules + skill + thin spec + короткий промпт |

Заповніть `docs/ab-experiment.md`: час, токени, переробки, якість, висновок.

---

## Task D — Verification layer (~20 хв)

1. Візьміть AI-згенерований код (свій або навмисно слабкий).
2. Пройдіть [`docs/verification-checklist.md`](./verification-checklist.md).
3. Задокументуйте в `docs/verification-report.md` **що спіймав** adversarial або тестовий шар.

---

## Thin spec wrapper (разом з C або D)

Односторінкова спека **до коду** — input для агента, не повний WS1-цикл:

```bash
# якщо openspec/ ще немає:
npx openspec@latest init
```

Створіть `openspec/changes/<id>/proposal.md` (або короткий `spec.md`) з acceptance
criteria. Промпт агенту: «реалізуй change `<id>`, дотримуйся spec».

`openspec validate --strict` — бажано, **archive не обов'язковий** для WS2.

---

## Приклади маленьких задач (orientation)

| Задача | Куди дивитися |
|--------|----------------|
| Тести для утиліти | `packages/common/src/**`, існуючі `*.test.ts` |
| Toolbar option | `packages/excalidraw/components/**` |
| Keyboard shortcut | `packages/excalidraw/actions/**`, `keys.ts` |
| Export helper | `packages/excalidraw/data/**` |

---

## Submit

```bash
git push -u origin ws02/<github-username>
# відкрийте PR у fork — шаблон .github/pull_request_template.md
```

CodeRabbit авто-рев'ю. Автор воркшопу — фідбек на ключові PR.

**DoD:** Tasks A–D + thin spec + PR title `WS2: <ім'я> — <задача>`.
