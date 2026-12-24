import { describe, expect, it } from "vitest";
import { evaluateModelReport } from "./modelReport";

const complete = {
  status: "READY" as const,
  triangles: 1224,
  textureAtlases: 0,
  textureMaxEdge: null,
  levelsCount: 6,
  posterKey: "models/D-1042/r3/poster.jpg",
  captureKeys: ["a", "b", "c"],
  fileSizeBytes: 25_688,
};

describe("model report", () => {
  it("passes every row for a processed model", () => {
    const report = evaluateModelReport(complete);
    expect(report.every((item) => item.ok)).toBe(true);
    expect(report.find((item) => item.key === "geometry")?.detail).toBe("1,224 triangles · limit 120,000");
    expect(report.find((item) => item.key === "textures")?.detail).toBe("Untextured, nothing to transcode");
    expect(report.find((item) => item.key === "levels")?.detail).toBe("6 storeys from the Lnn_ node names");
  });

  it("flags an over-budget geometry, a big file, too many atlases and missing stills", () => {
    const report = evaluateModelReport({
      ...complete,
      status: "FAILED",
      triangles: 125_226,
      fileSizeBytes: 9_000_000,
      textureAtlases: 7,
      textureMaxEdge: 3000,
      levelsCount: 0,
      posterKey: null,
      captureKeys: ["a"],
    });
    const failed = report.filter((item) => !item.ok).map((item) => item.key);
    expect(failed).toEqual(["geometry", "size", "textures", "levels", "preview"]);
  });

  it("does not claim a geometry pass when no triangle count was recorded", () => {
    const geometry = evaluateModelReport({ ...complete, triangles: null, status: "FAILED" }).find((item) => item.key === "geometry");
    expect(geometry?.ok).toBe(false);
    expect(geometry?.detail).toContain("No measured triangle count");
  });
});
