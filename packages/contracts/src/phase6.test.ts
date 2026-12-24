import { describe, expect, it } from "vitest";
import { modelLabelsInputSchema, modelSettingsInputSchema } from "./model-editor";
import { marketAdminInputSchema } from "./platform";

const market = {
  currency: "irt",
  currencyLabel: "Toman",
  currencyMinorUnits: "0",
  defaultLocale: "fa-IR",
  direction: "RTL",
  enabledDealTypes: ["SALE", "RENT", "PRE_SALE"],
  mapProvider: "  ",
  isActive: true,
  position: "1",
};

describe("model editor inputs", () => {
  it("accepts the three presets and three fallback rules", () => {
    expect(modelSettingsInputSchema.parse({ defaultPreset: "plan", fallbackRule: "HIDE" })).toEqual({
      defaultPreset: "plan",
      fallbackRule: "HIDE",
    });
    expect(modelSettingsInputSchema.safeParse({ defaultPreset: "top", fallbackRule: "HIDE" }).success).toBe(false);
    expect(modelSettingsInputSchema.safeParse({ defaultPreset: "plan", fallbackRule: "NONE" }).success).toBe(false);
  });

  it("trims storey labels, rejects blanks and empty arrays", () => {
    expect(modelLabelsInputSchema.parse({ labels: [{ levelIndex: 1, storeyLabel: "  Ground · lobby  " }] })).toEqual({
      labels: [{ levelIndex: 1, storeyLabel: "Ground · lobby" }],
    });
    expect(modelLabelsInputSchema.safeParse({ labels: [{ levelIndex: 1, storeyLabel: "   " }] }).success).toBe(false);
    expect(modelLabelsInputSchema.safeParse({ labels: [] }).success).toBe(false);
  });
});

describe("platform market input", () => {
  it("normalises the currency code to upper case, blank provider to null and numeric strings", () => {
    const parsed = marketAdminInputSchema.parse(market);
    expect(parsed).toMatchObject({
      currency: "IRT",
      currencyMinorUnits: 0,
      mapProvider: null,
      position: 1,
      enabledDealTypes: ["SALE", "RENT", "PRE_SALE"],
    });
  });

  it("rejects a bad currency code, locale, minor units and an empty deal list", () => {
    expect(marketAdminInputSchema.safeParse({ ...market, currency: "TOMAN" }).success).toBe(false);
    expect(marketAdminInputSchema.safeParse({ ...market, defaultLocale: "persian" }).success).toBe(false);
    expect(marketAdminInputSchema.safeParse({ ...market, currencyMinorUnits: "5" }).success).toBe(false);
    expect(marketAdminInputSchema.safeParse({ ...market, enabledDealTypes: [] }).success).toBe(false);
  });
});
