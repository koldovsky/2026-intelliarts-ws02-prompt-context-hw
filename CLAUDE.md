# CLAUDE.md — WS2 practice repo

Workshop: **Промптинг, context engineering, SDD і верифікація** (Intelliarts).

## Before coding

1. Read `docs/walkthrough.md` for homework tasks A–D.
2. Read `AGENTS.md` and `docs/memory/` if present (from WS1 onboarding).
3. Use prompt artifacts from `prompts/` — not one-off chat instructions.

## Commands

```bash
yarn install
yarn test
yarn start  # dev server
```

## WS2 focus

- Structured prompts as repo artifacts (GPT-5.5 markdown + Anthropic XML)
- Context: rules, skills (progressive disclosure), optional code-graph MCP
- Verification: `docs/verification-checklist.md` before considering work done
- Thin one-page spec as agent input — not a full OpenSpec archive cycle

See [AGENTS.md](./AGENTS.md) for Excalidraw memory-bank conventions.

## Testing conventions

- Follow existing patterns in `packages/<pkg>/tests/` — match describe/it structure and import style.
- Run `yarn test:app <package> --watch=false` before finishing any test task.
- New test files go under `packages/<pkg>/tests/`, not alongside source files.
- Do not edit production code unless a testability fix is required; if you do, explain it in the summary.
- Load `skills/add-utils-tests/SKILL.md` for step-by-step guidance on utils test tasks.
