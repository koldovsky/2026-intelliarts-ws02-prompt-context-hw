# Prompt artifact: <task-name>

## Baseline (weak)

```
допоможи з тестами для цього файлу
```

## Production — GPT-5.5 (markdown)

```markdown
Role: You are a senior engineer working in the Excalidraw monorepo (TypeScript, yarn, vitest).

# Goal
Add unit tests for <module> covering <behaviors>.

# Success criteria
- Tests pass via `yarn test <pattern>`
- No changes outside <scope>
- Edge cases: <list>

# Constraints
- Follow patterns in existing tests under <path>
- Do not mock internals that integration tests already cover

# Output
- Changed test files only
- Short summary of cases added

# Stop rules
- Run targeted tests after changes; stop when success criteria met
- Ask only if the target module path is ambiguous
```

## Production — Anthropic (XML)

```xml
<instructions>
You are a senior engineer in the Excalidraw monorepo (TypeScript, yarn, vitest).
Add unit tests for the module described in context. Follow existing test patterns.
Run `yarn test` for the affected package before finishing.
</instructions>

<context>
Target module: <path>
Reference tests: <path>
</context>

<constraints>
- Do not edit production code unless a testability fix is required
- Explain any testability fix in the summary
</constraints>

<output_format>
List test files changed and cases covered in bullet form.
</output_format>
```

## Tool fit notes

| Variant | Best for | Why |
|---------|----------|-----|
| GPT-5.5 markdown | Codex / ChatGPT API | Outcome-first, shorter |
| Anthropic XML | Claude Code | Structure + multishot |
