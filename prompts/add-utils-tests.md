# Prompt artifact: add-utils-tests

## Baseline (weak)

```text
Add unit tests for packages/utils/src covering geometry, bounds, and export helpers;
include edge cases such as segments touching at endpoints, points on boundaries,
rotated elements vs axis-aligned boxes, and run yarn test:app packages/utils --watch=false.
```

## Production — GPT-5.5 (markdown)

```markdown
Role: You are a senior engineer working in the Excalidraw monorepo (TypeScript, yarn, vitest).

# Goal
Add unit tests for `packages/utils/src` covering edge cases in the geometry, bounds, and export helpers.

# Success criteria
- Tests pass via `yarn test:app packages/utils --watch=false`
- Only test files under `packages/utils/tests/` change
- Edge cases covered:
  - line segments that only touch at an endpoint
  - collinear segments that overlap or share a span
  - points that sit exactly on a line, polygon, or ellipse boundary
  - bbox checks where containment, overlap, and equality are easy to confuse
  - rotated elements whose bounds are tested against axis-aligned boxes
  - export helpers that normalize mime types, dimensions, and embedded scene data

# Constraints
- Follow patterns in existing tests under `packages/utils/tests/`
- Do not mock internals that integration tests already cover
- Prefer focused unit coverage over broad integration-style setup

# Output
- Changed test files only
- Short summary of cases added

# Stop rules
- Run targeted tests after changes; stop when success criteria met
- Ask only if the target module path is ambiguous

# Self-check
Before stopping: confirm every item in "Success criteria" has at least one test case. If any criterion is uncovered, add it now rather than finishing early.
```

## Production — Anthropic (XML)

```xml
<instructions>
You are a senior engineer in the Excalidraw monorepo (TypeScript, yarn, vitest).
Add unit tests for the module described in context. Follow existing test patterns.
Run `yarn test:app packages/utils --watch=false` before finishing.
</instructions>

<context>
Target module: `packages/utils/src`
Reference tests: `packages/utils/tests/geometry.test.ts`, `packages/utils/tests/withinBounds.test.ts`, `packages/utils/tests/export.test.ts`, `packages/utils/tests/utils.unmocked.test.ts`
</context>

<examples>
describe("doLineSegmentsIntersect()", () => {
  it("returns true when segments only touch at an endpoint", () => {
    const a = lineSegment(pointFrom(0, 0), pointFrom(10, 0));
    const b = lineSegment(pointFrom(10, 0), pointFrom(15, 5));
    expect(doLineSegmentsIntersect(a, b)).toBe(true);
  });
});
</examples>

<constraints>
- Do not edit production code unless a testability fix is required
- Explain any testability fix in the summary
</constraints>

<output_format>
List test files changed and cases covered in bullet form. Mention any skipped case and why.

Self-check: before finishing, verify every success criterion has at least one corresponding test. Flag any uncovered criterion rather than silently skipping it.
</output_format>
```

## Tool fit notes

| Variant | Best for | Why |
|---------|----------|-----|
| GPT-5.5 markdown | Codex / ChatGPT API | Outcome-first, shorter |
| Anthropic XML | Claude Code | Structure + multishot |

## Notes

Use the GPT-5.5 markdown version for Codex-style code changes in this repo. It stays concise while still giving enough structure for targeted `packages/utils` test work.
