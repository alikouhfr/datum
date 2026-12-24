import type { CountryRepository, Market } from "../ports/country-repository";

export type MarketResolutionInput = {
  cookieCode?: string | null;
  headerCountry?: string | null;
  acceptLanguage?: string | null;
};

export type CountryService = {
  listActiveMarkets: () => Promise<Market[]>;
  getMarket: (code: string) => Promise<Market | null>;
  resolveMarket: (input: MarketResolutionInput) => Promise<Market | null>;
};

export const FALLBACK_MARKET_CODE = "ir";

// Precedence from the Phase 2 plan: remember-cookie, then the edge country header,
// then Accept-Language matched on the market's default locale, then position order.
export const resolveMarketCode = (markets: Market[], input: MarketResolutionInput): string => {
  const active = markets
    .filter((market) => market.isActive)
    .sort((a, b) => a.position - b.position);
  if (active.length === 0) return FALLBACK_MARKET_CODE;

  const codes = new Set(active.map((market) => market.code));
  const cookie = input.cookieCode?.trim().toLowerCase();
  if (cookie && codes.has(cookie)) return cookie;

  const header = input.headerCountry?.trim().toLowerCase();
  if (header && codes.has(header)) return header;

  for (const preference of (input.acceptLanguage ?? "").split(",")) {
    const [rawTag, ...params] = preference.trim().split(";");
    const quality = params.find((param) => param.trim().startsWith("q="));
    if (quality && Number(quality.trim().slice(2)) === 0) continue;
    const language = (rawTag ?? "").trim().toLowerCase().split("-")[0];
    if (!language) continue;
    const match = active.find(
      (market) => market.defaultLocale.toLowerCase().split("-")[0] === language,
    );
    if (match) return match.code;
  }

  return active[0]?.code ?? FALLBACK_MARKET_CODE;
};

export const createCountryService = (repository: CountryRepository): CountryService => {
  const listActiveMarkets = async () =>
    (await repository.listActive())
      .filter((market) => market.isActive)
      .sort((a, b) => a.position - b.position);

  return {
    listActiveMarkets,

    getMarket: async (code) => {
      const market = await repository.findByCode(code.toLowerCase());
      return market?.isActive ? market : null;
    },

    resolveMarket: async (input) => {
      const markets = await listActiveMarkets();
      if (markets.length === 0) return null;
      const code = resolveMarketCode(markets, input);
      return markets.find((market) => market.code === code) ?? null;
    },
  };
};
