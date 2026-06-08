# Agent instructions

## Memory bank (`docs/memory/`)

The memory bank is the **short, always-current reference** agents should read at the start of a task and update when the codebase changes. It complements — but does not replace — longer docs in `docs/technical/` and `docs/walkthrough.md`.

| File | Purpose | Update when… |
|---|---|---|
| `projectbrief.md` | What this repo is, goals, constraints, app vs library split | Scope, product goals, or repo identity changes |
| `techContext.md` | Stack, versions, yarn commands, workspace layout, config files | Dependencies, scripts, package structure, or tooling change |
| `systemPatterns.md` | Architecture pillars: elements, appState, actions, rendering, how they connect | New/changed patterns in element model, state, actions, or render pipeline |

**Keep each file ≤ ~200 lines.** Prefer dense, scannable Markdown (headings, tables, bullet lists). Link to source files and symbols, not long prose.

### When to update

Update the memory bank **before finishing** any change that alters how the repo works or is understood:

- New or renamed package, workspace, or major module
- New element type, action, state field, or render path
- Changed yarn scripts, build tooling, or dependency versions
- New architectural convention agents should follow
- OpenSpec change merged or archived that affects behavior or structure

Do **not** update for trivial fixes (typos, one-off refactors with no pattern impact) unless they correct outdated facts in the bank.

### How to update

1. **Read** all three memory-bank files (and skim `docs/technical/architecture.md` if the change is architectural).
2. **Verify every claim against the code** — file paths, exports, versions from `package.json`, command names from root `package.json` scripts. No placeholders, no guessed APIs.
3. **Edit only what changed** — surgical diffs; remove or rewrite stale sections instead of appending duplicates.
4. **Route content to the right file:**
   - Product intent, constraints → `projectbrief.md`
   - Tooling, commands, packages, env/config → `techContext.md`
   - Runtime design, data flow, invariants → `systemPatterns.md`
5. **Cross-link** between the three files where helpful (each file already has a “Related docs” section).
6. **Do not duplicate** `docs/technical/architecture.md` — the memory bank summarizes; architecture.md goes deep (diagrams, long traces). If both need the same fact, keep the one-line version in memory bank and the detailed version in architecture.md.

### Quality bar

- Facts must match the current tree; if unsure, read the source before writing.
- Use Excalidraw-specific terms (elements, appState, actions, Scene, roughjs) — not generic React advice.
- Preserve the four-pillar framing in `systemPatterns.md` unless the architecture itself changed.
- After updating, scan all three files for contradictions (e.g. version drift between `techContext.md` and `package.json`).

### What not to put in the memory bank

- Step-by-step task lists or OpenSpec proposals → `openspec/changes/`
- Full walkthroughs or grading notes → `docs/walkthrough.md`
- Deep dives with large Mermaid diagrams → `docs/technical/architecture.md`

## WS2 homework conventions (Intelliarts 09.06.2026)

This repo is the **WS2 practice fork**. Homework is **artifacts-first** — see `docs/walkthrough.md`.

| Artifact | Path |
|----------|------|
| Prompt templates | `prompts/<task>.md` (GPT-5.5 markdown + Anthropic XML) |
| Context layer report | `docs/context-layer.md` |
| A/B experiment | `docs/ab-experiment.md` |
| Verification | `docs/verification-report.md` + `docs/verification-checklist.md` |
| Thin spec (agent input) | `openspec/changes/<id>/proposal.md` — archive optional |

- Reusable prompts live in `prompts/` — not chat history.
- Run verification checklist before considering work done.
- Optional bonus: code-graph MCP ([CodeGraphContext](https://github.com/CodeGraphContext/CodeGraphContext)) for structural queries.
