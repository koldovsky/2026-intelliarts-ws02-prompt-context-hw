# Verification report (WS2 Task D)

## Scope

AI-generated test additions on branch `ws02/a-shutka`:
- `packages/utils/tests/geometry.test.ts` (+19 lines)
- `packages/utils/tests/withinBounds.test.ts` (+54 lines)
- `packages/utils/tests/export.test.ts` (+19 lines)
- `packages/utils/tests/bbox.test.ts` (new, 64 lines)

Spec: `openspec/changes/add-utils-tests/proposal.md`

---

## Layer results

| Layer | Pass/Fail | Notes |
|-------|-----------|-------|
| Typecheck (`tsc --noEmit`) | ✅ Pass | No type errors in utils package |
| Lint (ESLint on changed files) | ✅ Pass | No lint warnings |
| Unit tests (`yarn test:app packages/utils --watch=false`) | ✅ Pass | 37 passed, 2 skipped (pre-existing skips) |
| AI adversarial review | ⚠️ 3 issues found | See below |

---

## Adversarial prompt used

```text
Review the changes in this PR. Find at least 3 concrete problems:
wrong API usage, missing edge cases, security issues, test gaps, or spec mismatches.
Cite file:line for each finding. If fewer than 3 real issues exist, explain why.
```

---

## Issues caught by adversarial layer

### Issue 1 — Spec mismatch: missing endpoint-touch test for `segmentsIntersectAt`

**File:** `packages/utils/tests/geometry.test.ts:169-181`
**Category:** spec mismatch / test gap
**Layer that caught it:** AI adversarial review

Spec acceptance criterion: *"geometry: line segments that touch only at an endpoint → not counted as intersecting"*

The new tests cover collinear overlap (`segmentsIntersectAt` returns null) but the
endpoint-touch case is only tested for `doLineSegmentsIntersect` in `bbox.test.ts:37`,
not for `segmentsIntersectAt`. The two functions have different semantics. A normal
review would see "touching endpoint test exists" and move on — the wrong file for the
target function.

### Issue 2 — Spec mismatch: `exportEmbedScene` test does not verify round-trip

**File:** `packages/utils/tests/export.test.ts:139-150`
**Category:** spec mismatch
**Layer that caught it:** AI adversarial review

Spec acceptance criterion: *"export: ... embedded scene data round-trip"*

The test asserts only that `exportEmbedScene: true` is forwarded as an option to the
underlying `exportToSvg` spy. It does not parse the resulting SVG to confirm that scene
data was actually embedded and can be decoded. A human review would likely accept this
as "the embed test" and miss the missing assertion.

### Issue 3 — Known gap: non-rectangle element types untested in `withinBounds`

**File:** `packages/utils/tests/withinBounds.test.ts:317`
**Category:** incomplete coverage
**Layer that caught it:** AI adversarial review (TODO comment)

```ts
// TODO test linear, freedraw, and diamond element types (+rotated)
```

The acceptance criteria specify rotated element coverage. Only rectangles are tested.
Linear and freedraw elements compute bounds differently (via point arrays), so the
rotated-rectangle test does not substitute for them.

---

## What normal review would have missed

- **Issue 1** — A reviewer would see `bbox.test.ts:37` ("touching at endpoint") and
  assume the geometry criterion was covered, without noticing it tests a different
  function (`doLineSegmentsIntersect` vs `segmentsIntersectAt`).
- **Issue 2** — The test name "with exportEmbedScene" and the passing green CI are
  convincing; checking whether the SVG output actually contains scene data requires
  an adversarial mindset, not a structural read.
- **Issue 3** — The TODO is easy to overlook in a diff scan; the adversarial prompt
  explicitly hunts for gaps against the spec.

---

## Verdict

Static and unit layers confirmed no regressions. The adversarial layer caught 3 real
issues (2 spec mismatches, 1 open gap) that the test suite did not surface because the
tests themselves were the subject of review. This is the canonical case for adversarial
prompting: unit tests cannot catch gaps in unit tests.
