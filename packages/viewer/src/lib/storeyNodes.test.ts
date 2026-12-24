import { describe, expect, it } from "vitest";
import { storeyIndexFromName } from "./storeyNodes";

describe("storey node names", () => {
  it("reads the Lnn_ prefix used by the authoring contract", () => {
    expect(storeyIndexFromName("L01_Storey")).toBe(1);
    expect(storeyIndexFromName("L12_Massing")).toBe(12);
    expect(storeyIndexFromName("L00_Ground")).toBeNull();
    expect(storeyIndexFromName("Storey_1")).toBeNull();
    expect(storeyIndexFromName("l03_storey")).toBeNull();
  });
});
