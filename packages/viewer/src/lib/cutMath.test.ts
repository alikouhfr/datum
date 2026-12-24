import { describe, expect, it } from "vitest";
import { ALL_LEVELS_OFFSET, allLevelsCutConstant, cutHeightForStoreyTop, defaultPlanCut, planeConstantFor, WALL_CUT_EPSILON } from "./cutMath";

// Storey tops for the fixture: PLINTH 0.44 + n * LEVEL_H(3.0) for n = 1..6.
const storeys = [1, 2, 3, 4, 5, 6].map((n) => ({ levelIndex: n, top: 0.44 + n * 3 }));
const maxY = storeys[5]?.top ?? 0;

describe("section cut math", () => {
  it("cuts 0.22 m below the storey node's top of walls", () => {
    expect(cutHeightForStoreyTop(9.44)).toBeCloseTo(9.44 - WALL_CUT_EPSILON, 6);
    expect(planeConstantFor(storeys, 3, maxY)).toBeCloseTo(9.22, 6);
    expect(planeConstantFor(storeys, 5, maxY)).toBeCloseTo(15.22, 6);
  });

  it("parks the plane 10 m above the model for All levels", () => {
    expect(planeConstantFor(storeys, null, maxY)).toBeCloseTo(maxY + ALL_LEVELS_OFFSET, 6);
    expect(allLevelsCutConstant(18.44)).toBeCloseTo(28.44, 6);
  });

  it("falls back to All levels when the requested level is unknown", () => {
    expect(planeConstantFor(storeys, 9, maxY)).toBeCloseTo(maxY + ALL_LEVELS_OFFSET, 6);
    expect(planeConstantFor([], 1, 5)).toBeCloseTo(5 + ALL_LEVELS_OFFSET, 6);
  });

  it("picks level 3 for the plan preset, or the top storey for a two-storey model", () => {
    expect(defaultPlanCut([{ levelIndex: 1 }, { levelIndex: 2 }, { levelIndex: 3 }, { levelIndex: 4 }])).toBe(3);
    expect(defaultPlanCut([{ levelIndex: 1 }, { levelIndex: 2 }])).toBe(2);
    expect(defaultPlanCut([])).toBeNull();
    expect(defaultPlanCut([{ levelIndex: 4 }, { levelIndex: 5 }])).toBe(5);
  });
});
