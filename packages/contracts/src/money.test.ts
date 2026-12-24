import { describe, expect, it } from "vitest";
import { formatMoney } from "./money";

describe("formatMoney", () => {
  it("formats Toman with no minor unit and a label", () => {
    expect(formatMoney({ amount: 17_800_000_000, minorUnits: 0, label: "Toman" })).toBe("17,800,000,000 Toman");
    expect(formatMoney({ amount: 17_800_000_000_000n, minorUnits: 0 })).toBe("17,800,000,000,000");
  });

  it("formats two-decimal currencies from minor units", () => {
    expect(formatMoney({ amount: 125_000_000, minorUnits: 2, label: "TRY" })).toBe("1,250,000.00 TRY");
    expect(formatMoney({ amount: 125_000_000, minorUnits: 2, label: "AED", locale: "en-AE" })).toBe(
      "1,250,000.00 AED",
    );
  });

  it("compacts to B and M with one decimal when needed", () => {
    expect(formatMoney({ amount: 17_800_000_000, compact: true })).toBe("17.8 B");
    expect(formatMoney({ amount: 4_200_000_000, compact: true })).toBe("4.2 B");
    expect(formatMoney({ amount: 4_000_000_000, compact: true })).toBe("4 B");
    expect(formatMoney({ amount: 96_200_000, compact: true })).toBe("96.2 M");
  });

  it("falls back to the full form under one million and keeps the label", () => {
    expect(formatMoney({ amount: 850_000, compact: true, label: "Toman" })).toBe("850,000 Toman");
  });

  it("returns a dash for a missing amount", () => {
    expect(formatMoney({ amount: Number.NaN })).toBe("—");
  });
});
