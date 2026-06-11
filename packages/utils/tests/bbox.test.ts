import { lineSegment, pointFrom } from "@excalidraw/math";

import type { GlobalPoint, LineSegment } from "@excalidraw/math";

import {
  doBBoxesIntersect,
  doLineSegmentsIntersect,
  getBBox,
} from "../src/bbox";

describe("getBBox()", () => {
  it("returns the axis-aligned bounds for a line segment", () => {
    const segment: LineSegment<GlobalPoint> = lineSegment(
      pointFrom(8, 2),
      pointFrom(3, 10),
    );

    expect(getBBox(segment)).toEqual([3, 2, 8, 10]);
  });
});

describe("doBBoxesIntersect()", () => {
  it("treats touching edges as intersection", () => {
    expect(doBBoxesIntersect([0, 0, 10, 10], [10, 2, 20, 8])).toBe(true);
  });

  it("treats equal boxes as intersection", () => {
    expect(doBBoxesIntersect([0, 0, 10, 10], [0, 0, 10, 10])).toBe(true);
  });

  it("returns false when boxes are disjoint", () => {
    expect(doBBoxesIntersect([0, 0, 10, 10], [11, 11, 20, 20])).toBe(false);
  });
});

describe("doLineSegmentsIntersect()", () => {
  it("returns true when segments only touch at an endpoint", () => {
    const a = lineSegment(pointFrom(0, 0), pointFrom(10, 0));
    const b = lineSegment(pointFrom(10, 0), pointFrom(15, 5));

    expect(doLineSegmentsIntersect(a, b)).toBe(true);
  });

  it("returns true for collinear segments that overlap", () => {
    const a = lineSegment(pointFrom(0, 0), pointFrom(10, 0));
    const b = lineSegment(pointFrom(5, 0), pointFrom(15, 0));

    expect(doLineSegmentsIntersect(a, b)).toBe(true);
  });

  it("returns true for collinear segments that share a span", () => {
    const a = lineSegment(pointFrom(0, 0), pointFrom(10, 0));
    const b = lineSegment(pointFrom(2, 0), pointFrom(8, 0));

    expect(doLineSegmentsIntersect(a, b)).toBe(true);
  });

  it("returns false for parallel but separated segments", () => {
    const a = lineSegment(pointFrom(0, 0), pointFrom(10, 0));
    const b = lineSegment(pointFrom(0, 1), pointFrom(10, 1));

    expect(doLineSegmentsIntersect(a, b)).toBe(false);
  });
});
