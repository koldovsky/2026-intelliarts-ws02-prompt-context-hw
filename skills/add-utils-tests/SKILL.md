# Skill: add-utils-tests

## When to load
Load this skill when asked to add or extend tests under `packages/utils/tests/`.
Do NOT load it in every chat — only when working on utils test tasks.

## Steps

1. Read the target function(s) in `packages/utils/src/` to understand the API surface and edge cases.
2. Check existing tests in `packages/utils/tests/` for patterns — match describe/it structure and import style.
3. Write focused unit tests: one `describe` per function, one `it()` per distinct behavior.
4. Prioritise boundary and edge cases:
   - segments touching only at an endpoint vs. overlapping
   - points exactly on a boundary (line, polygon, ellipse)
   - bbox containment vs. overlap vs. equality
   - rotated elements tested against axis-aligned boxes
   - export helpers: mime types, dimensions, embedded scene data
5. Run `yarn test:app packages/utils --watch=false` and confirm all pass.
6. Self-check: every item in the success criteria has at least one test case; flag any gap before finishing.

## Reference files

| File | Covers |
|------|--------|
| `packages/utils/tests/geometry.test.ts` | line/segment intersection, collinear, touching endpoints |
| `packages/utils/tests/withinBounds.test.ts` | bbox containment, overlap, equality edge cases |
| `packages/utils/tests/export.test.ts` | mime types, dimensions, embedded scene data |
| `packages/utils/tests/bbox.test.ts` | bbox-specific helpers |
