import { describe, expect, it } from "vitest";
import { allLevelsReadout, formatFileSize, formatStageChip, levelReadout } from "./readout";
import type { StageLevel } from "../types";

const levels: StageLevel[] = Array.from({ length: 6 }, (_, index) => ({
  levelIndex: index + 1,
  nodeName: `L0${index + 1}_Storey`,
  storeyLabel: `LEVEL 0${index + 1}`,
  unitsCount: 2,
  areaM2: 185,
}));

describe("stage readouts", () => {
  it("summarises all levels from the same rows the geometry uses", () => {
    expect(allLevelsReadout(levels)).toBe("ALL LEVELS · 6 STOREYS · 12 UNITS · 1,110 m²");
    expect(allLevelsReadout([levels[0] as StageLevel])).toBe("ALL LEVELS · 1 STOREY · 2 UNITS · 185 m²");
  });

  it("describes one level with its units and area", () => {
    expect(levelReadout({ ...(levels[2] as StageLevel), unitsCount: 2, areaM2: 92.5 })).toBe("LEVEL 03 · 2 UNITS · 92.5 m²");
    expect(levelReadout({ levelIndex: 7, nodeName: "L07_X", storeyLabel: "", unitsCount: 1, areaM2: null })).toBe("LEVEL 07 · 1 UNIT");
  });

  it("omits unit and area clauses when the model levels carry neither", () => {
    expect(allLevelsReadout([{ levelIndex: 1, nodeName: "L01_A", storeyLabel: "LEVEL 01", unitsCount: null, areaM2: null }])).toBe("ALL LEVELS · 1 STOREY");
    expect(levelReadout({ levelIndex: 2, nodeName: "L02_A", storeyLabel: "LEVEL 02", unitsCount: null, areaM2: null })).toBe("LEVEL 02");
  });

  it("shows KB under a megabyte and MB with one decimal above", () => {
    expect(formatFileSize(25_688)).toBe("25 KB");
    expect(formatFileSize(512_000)).toBe("500 KB");
    expect(formatFileSize(1_048_576)).toBe("1.0 MB");
    expect(formatFileSize(4_404_019)).toBe("4.2 MB");
  });

  it("formats the file chip from the model row", () => {
    expect(formatStageChip({ fileName: "sarvgharbi-v3.glb", format: "glb", sizeBytes: 4_404_019, triangles: 86_400 })).toBe(
      "sarvgharbi-v3.glb · GLB 2.0 · Draco · 4.2 MB · 86.4k tris",
    );
    expect(formatStageChip({ fileName: "small.glb", format: "glb", sizeBytes: 512_000, triangles: 940 })).toBe(
      "small.glb · GLB 2.0 · Draco · 500 KB · 940 tris",
    );
    expect(formatStageChip({ fileName: "x.glb", format: "glb", sizeBytes: 1_048_576, triangles: null })).toBe(
      "x.glb · GLB 2.0 · Draco · 1.0 MB · —",
    );
  });
});
