// Section cut math shared by the viewer and the still renderer. The plane is
// Vector3(0, -1, 0) so everything above y = constant is discarded; cutting at the top
// of the walls (0.22 m under the storey node's top) keeps the storey's rooms visible
// instead of the next slab covering them.

export const WALL_CUT_EPSILON = 0.22;
export const ALL_LEVELS_OFFSET = 10;

export type CutStorey = {
  levelIndex: number;
  top: number;
};

export const cutHeightForStoreyTop = (top: number): number => top - WALL_CUT_EPSILON;

export const allLevelsCutConstant = (maxY: number): number => maxY + ALL_LEVELS_OFFSET;

export const planeConstantFor = (
  storeys: CutStorey[],
  cutLevel: number | null,
  maxY: number,
): number => {
  if (cutLevel === null) return allLevelsCutConstant(maxY);
  const storey = storeys.find((entry) => entry.levelIndex === cutLevel);
  return storey ? cutHeightForStoreyTop(storey.top) : allLevelsCutConstant(maxY);
};

// Plan from above cuts at level 3 for a normal building, or the top storey when the model
// has fewer storeys.
export const defaultPlanCut = (levels: Array<{ levelIndex: number }>): number | null => {
  if (levels.length === 0) return null;
  if (levels.some((level) => level.levelIndex === 3)) return 3;
  return levels[levels.length - 1]?.levelIndex ?? null;
};
