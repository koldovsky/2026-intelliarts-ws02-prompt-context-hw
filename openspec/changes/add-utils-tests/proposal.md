# Add utils edge-case tests

## Why

`packages/utils/src` geometry, bounds, and export helpers lacked edge-case coverage.
Boundary conditions (touching segments, exact-boundary points, rotated elements vs.
axis-aligned boxes) were reachable in production but invisible to the test suite.

## What Changes

- Add edge-case tests to `packages/utils/tests/geometry.test.ts`
- Add edge-case tests to `packages/utils/tests/withinBounds.test.ts`
- Add edge-case tests to `packages/utils/tests/export.test.ts`
- Add new file `packages/utils/tests/bbox.test.ts` for bbox-specific helpers

No production code changes unless a testability fix is required.

## Acceptance Criteria

- `yarn test:app packages/utils --watch=false` passes with no failures
- geometry: line segments that touch only at an endpoint → not counted as intersecting
- geometry: collinear segments that overlap or share a span → correctly detected
- withinBounds: points exactly on a bbox boundary → treated as inside
- withinBounds: rotated element vs. axis-aligned box → containment ≠ overlap
- export: mime-type normalisation, dimension clamping, embedded scene data round-trip
- bbox: containment, overlap, and equality are not confused with each other
- Only files under `packages/utils/tests/` change

## Scope

- **In scope:** `packages/utils/tests/`
- **Out of scope:** production source, other packages, snapshots
