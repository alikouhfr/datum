import { describe, expect, it } from "vitest";
import type { Market } from "../ports/country-repository";
import { resolveMarketCode } from "./country-service";

const market = (
  overrides: Partial<Market> & Pick<Market, "id" | "code" | "defaultLocale" | "position">,
): Market => ({
  name: "Market",
  currency: "XXX",
  currencyLabel: "X",
  currencyMinorUnits: 0,
  direction: "LTR",
  enabledDealTypes: ["SALE"],
  mapProvider: null,
  isActive: true,
  ...overrides,
});

const markets = [
  market({ id: "0", code: "xx", defaultLocale: "xx-XX", position: 0, isActive: false }),
  market({
    id: "1",
    code: "ir",
    defaultLocale: "fa-IR",
    position: 1,
    direction: "RTL",
    enabledDealTypes: ["SALE", "RENT", "PRE_SALE", "EXCHANGE"],
  }),
  market({ id: "2", code: "tr", defaultLocale: "tr-TR", position: 2 }),
];

describe("resolveMarketCode", () => {
  it("prefers the remember cookie over everything else", () => {
    expect(resolveMarketCode(markets, { cookieCode: "tr", headerCountry: "IR", acceptLanguage: "fa" })).toBe("tr");
  });

  it("ignores a stale cookie and falls through to the edge country header", () => {
    expect(resolveMarketCode(markets, { cookieCode: "zz", headerCountry: "TR" })).toBe("tr");
  });

  it("matches Accept-Language by the market default locale", () => {
    expect(resolveMarketCode(markets, { acceptLanguage: "fa-IR,en;q=0.8" })).toBe("ir");
    expect(resolveMarketCode(markets, { acceptLanguage: "tr-TR,tr;q=0.9" })).toBe("tr");
    expect(resolveMarketCode(markets, { acceptLanguage: "en-US,en;q=0.7" })).toBe("ir");
  });

  it("skips languages weighted q=0", () => {
    expect(resolveMarketCode(markets, { acceptLanguage: "tr;q=0,fa;q=0.5" })).toBe("ir");
    expect(resolveMarketCode(markets, { acceptLanguage: "tr-TR;q=0,en;q=0.8" })).toBe("ir");
  });

  it("falls back to the first active market in position order", () => {
    expect(resolveMarketCode(markets, {})).toBe("ir");
  });

  it("never resolves to an inactive market even if it sits first", () => {
    expect(resolveMarketCode(markets, { cookieCode: "xx", acceptLanguage: "xx-XX" })).toBe("ir");
  });
});
