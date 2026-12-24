import { notFound } from "next/navigation";
import type { MoneySpec } from "@datum/contracts";
import type { CountryInventoryCounts, Market, PropertyCard } from "@datum/core";
import { toListingSummary } from "@/features/listings";
import type { ListingSummary } from "@/features/listings";
import { toMarketOptions } from "@/features/market";
import type { MarketOption } from "@/features/market";
import { getCore } from "@/shared/lib/core";
import { getMarketByCode, listMarkets } from "@/shared/lib/markets";

export type HomeData = {
  market: Market;
  markets: MarketOption[];
  counts: CountryInventoryCounts;
  latest: ListingSummary[];
  featured: PropertyCard | null;
  featuredSummary: ListingSummary | null;
};

export const loadHomeData = async (code: string): Promise<HomeData> => {
  const market = await getMarketByCode(code);
  if (!market) notFound();

  const core = getCore();
  const [markets, counts, latestCards, modeled] = await Promise.all([
    listMarkets(),
    core.property.counts(market.id),
    core.property.listPublished(market.id, { limit: 5 }),
    core.property.search(market.id, { model: true, sort: "newest" }),
  ]);

  const money: MoneySpec = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };
  const featured = modeled.listings[0] ?? null;

  return {
    market,
    markets: toMarketOptions(markets),
    counts,
    latest: latestCards.map((card) => toListingSummary(card, money, market.code)),
    featured,
    featuredSummary: featured ? toListingSummary(featured, money, market.code) : null,
  };
};
