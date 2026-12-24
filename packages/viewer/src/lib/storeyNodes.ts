import { Box3 } from "three";
import type { Object3D } from "three";
import type { CutStorey } from "./cutMath";

export type LoadedStorey = CutStorey & {
  nodeName: string;
  base: number;
};

export const STOREY_PATTERN = /^L(\d{2})_/;

export const storeyIndexFromName = (name: string): number | null => {
  const match = STOREY_PATTERN.exec(name);
  if (!match?.[1]) return null;
  const index = Number(match[1]);
  return index >= 1 ? index : null;
};

// Storeys come from the loaded GLB's node names (L01_*, L02_*…), not from guesswork about
// heights: each node's own Box3 gives its wall top for the cut plane.
export const collectStoreys = (root: Object3D): LoadedStorey[] => {
  const byLevel = new Map<number, LoadedStorey>();
  root.traverse((node) => {
    const levelIndex = storeyIndexFromName(node.name);
    if (levelIndex === null || byLevel.has(levelIndex)) return;
    const box = new Box3().setFromObject(node);
    if (box.isEmpty()) return;
    byLevel.set(levelIndex, {
      levelIndex,
      nodeName: node.name,
      base: box.min.y,
      top: box.max.y,
    });
  });
  return [...byLevel.values()].sort((a, b) => a.levelIndex - b.levelIndex);
};
