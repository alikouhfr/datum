import { describe, expect, it } from "vitest";
import { detectStoreys, evaluateModelCheck, footprintDistance, MODEL_LIMITS, storeyIndex } from "./modelChecks";
import type { ModelMetrics } from "./modelChecks";

const fixtureMetrics = (overrides: Partial<ModelMetrics> = {}): ModelMetrics => ({
  triangles: 86_400,
  sizeBytes: Math.round(4.2 * 1_048_576),
  textureAtlases: 4,
  textureMaxEdge: 2048,
  nodeNames: ["Building", "L01_Storey", "L02_Storey", "L03_Storey", "L06_Storey", "Roof_Parapet", "Site_Ground"],
  bounds: { minX: -8, maxX: 8, minZ: -11, maxZ: 0, minY: 0, maxY: 10.44 },
  ...overrides,
});

const failureCodes = (metrics: ModelMetrics): string[] => {
  const result = evaluateModelCheck(metrics);
  return result.ok ? [] : result.failures.map((failure) => failure.code);
};

const failureMessages = (metrics: ModelMetrics): string => {
  const result = evaluateModelCheck(metrics);
  return result.ok ? "" : result.failures.map((failure) => failure.message).join(" | ");
};

describe("storey node detection", () => {
  it("reads two-digit storey prefixes and rejects the rest", () => {
    expect(storeyIndex("L01_Storey")).toBe(1);
    expect(storeyIndex("L18_Massing")).toBe(18);
    expect(storeyIndex("L00_Storey")).toBeNull();
    expect(storeyIndex("L1_Storey")).toBeNull();
    expect(storeyIndex("l01_storey")).toBeNull();
    expect(storeyIndex("Site_Ground")).toBeNull();
  });

  it("sorts storeys by level index and reports duplicate indices", () => {
    const detected = detectStoreys(["L03_B", "L01_A", "L03_C", "Roof", "L02_A"]);
    expect(detected.storeys).toEqual([
      { levelIndex: 1, nodeName: "L01_A" },
      { levelIndex: 2, nodeName: "L02_A" },
      { levelIndex: 3, nodeName: "L03_B" },
    ]);
    expect(detected.duplicates).toEqual([3]);
  });

  it("keeps storeys past 09 in numeric order (L10 after L09)", () => {
    const names = Array.from({ length: 12 }, (_, index) => `L${String(index + 1).padStart(2, "0")}_Storey`);
    expect(detectStoreys(names.reverse()).storeys.map((storey) => storey.levelIndex)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });
});

describe("origin footprint distance", () => {
  it("is zero when the origin lies inside the footprint and otherwise the gap to the box", () => {
    expect(footprintDistance({ minX: -8, maxX: 8, minZ: -11, maxZ: 0, minY: 0, maxY: 9 })).toBe(0);
    expect(footprintDistance({ minX: 0.4, maxX: 8, minZ: -11, maxZ: 0, minY: 0, maxY: 9 })).toBeCloseTo(0.4, 5);
    expect(footprintDistance({ minX: 0.3, maxX: 8, minZ: 0.4, maxZ: 9, minY: 0, maxY: 9 })).toBeCloseTo(0.5, 5);
  });
});

describe("evaluateModelCheck", () => {
  it("passes a fixture that sits at every budget edge", () => {
    const result = evaluateModelCheck(
      fixtureMetrics({ triangles: MODEL_LIMITS.triangles, sizeBytes: MODEL_LIMITS.sizeBytes, textureAtlases: MODEL_LIMITS.textureAtlases, textureMaxEdge: MODEL_LIMITS.textureMaxEdge, bounds: { minX: 0.5, maxX: 8, minZ: -11, maxZ: 0, minY: -0.5, maxY: 9 } }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.storeys).toHaveLength(4);
  });

  it("fails the triangle and size budgets with a reason and a recovery hint", () => {
    const messages = failureMessages(fixtureMetrics({ triangles: 130_000, sizeBytes: 9 * 1_048_576 }));
    expect(messages).toContain("Triangles 130,000 exceed the 120,000 limit");
    expect(messages).toContain("Decimate to 120,000 triangles or fewer");
    expect(messages).toContain("File size 9.0 MB exceeds the 8.0 MB limit");
    expect(failureCodes(fixtureMetrics({ triangles: 120_001 }))).toEqual(["TRIANGLES"]);
  });

  it("fails oversized textures and too many atlases", () => {
    expect(failureCodes(fixtureMetrics({ textureMaxEdge: 4096 }))).toEqual(["TEXTURE_EDGE"]);
    expect(failureMessages(fixtureMetrics({ textureMaxEdge: 4096 }))).toContain("4096 px");
    expect(failureCodes(fixtureMetrics({ textureAtlases: 7 }))).toEqual(["TEXTURE_ATLASES"]);
    expect(failureMessages(fixtureMetrics({ textureAtlases: 7 }))).toContain("7 texture atlases");
  });

  it("fails a model without storey nodes and names the expected prefix", () => {
    const result = evaluateModelCheck(fixtureMetrics({ nodeNames: ["Building", "Roof", "Ground"] }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.failures.map((failure) => failure.code)).toEqual(["LEVELS"]);
      expect(result.failures[0]?.message).toContain("Lnn_ prefix");
    }
    expect(failureCodes(fixtureMetrics({ nodeNames: ["L01_A", "L01_B"] }))).toEqual(["LEVELS"]);
  });

  it("fails geometry outside the origin tolerance, horizontally or below/above ground", () => {
    const horizontal = failureMessages(fixtureMetrics({ bounds: { minX: 0.6, maxX: 9, minZ: -11, maxZ: 0, minY: 0, maxY: 9 } }));
    expect(horizontal).toContain("0.60 m outside the building footprint");
    const vertical = failureMessages(fixtureMetrics({ bounds: { minX: -8, maxX: 8, minZ: -11, maxZ: 0, minY: 0.7, maxY: 9 } }));
    expect(vertical).toContain("0.70 m off the ground plane");
    expect(failureCodes(fixtureMetrics({ bounds: { minX: -8, maxX: 8, minZ: -11, maxZ: 0, minY: 0.4, maxY: 9 } }))).toEqual([]);
  });

  it("fails an empty file and files without geometry bounds", () => {
    expect(failureCodes(fixtureMetrics({ triangles: 0 }))).toEqual(["EMPTY"]);
    expect(failureCodes(fixtureMetrics({ bounds: null }))).toEqual(["EMPTY"]);
  });
});
