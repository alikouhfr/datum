import { describe, expect, it } from "vitest";
import { majorToMinorText, minorToMajorText } from "./price-input";

describe("price input conversion", () => {
  it("converts whole major units to minor unit digits", () => {
    expect(majorToMinorText("8000000000", 0)).toBe("8000000000");
    expect(majorToMinorText("1,250,000", 2)).toBe("125000000");
    expect(majorToMinorText("1250000.5", 2)).toBe("125000050");
    expect(majorToMinorText("0", 2)).toBe("0");
  });

  it("rejects text that is not a price or carries sub-unit precision", () => {
    expect(majorToMinorText("", 2)).toBeNull();
    expect(majorToMinorText("12a", 2)).toBeNull();
    expect(majorToMinorText("-5", 2)).toBeNull();
    expect(majorToMinorText("1.234", 2)).toBeNull();
    expect(majorToMinorText("1.200", 2)).toBe("120");
  });

  it("round-trips minor digits back to the major text shown in the inputs", () => {
    expect(minorToMajorText("125000000", 2)).toBe("1250000");
    expect(minorToMajorText("125000050", 2)).toBe("1250000.5");
    expect(minorToMajorText("17800000000", 0)).toBe("17800000000");
    expect(minorToMajorText("not-a-number", 0)).toBe("");
  });
});
