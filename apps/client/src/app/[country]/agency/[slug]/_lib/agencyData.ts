import { notFound } from "next/navigation";
import type { MoneySpec } from "@datum/contracts";
import type { AgencyRecord, CountryInventoryCounts, Market } from "@datum/core";
import { toListingSummary } from "@/features/listings";
import type { ListingSummary } from "@/features/listings";
import { toMarketOptions } from "@/features/market";
import type { MarketOption } from "@/features/market";
import { getCore } from "@/shared/lib/core";
import { getMarketByCode, listMarkets } from "@/shared/lib/markets";

export type AgencyData = {
  market: Market;
  markets: MarketOption[];
  counts: CountryInventoryCounts;
  agency: AgencyRecord;
  listings: ListingSummary[];
};

// An agency slug only resolves inside the market it belongs to; a slug from another
// market is treated as unknown.
export const loadAgencyData = async (code: string, slug: string): Promise<AgencyData> => {
  const market = await getMarketByCode(code);
  if (!market) notFound();

  const core = getCore();
  const [agency, markets, counts] = await Promise.all([
    core.agency.findBySlug(slug),
    listMarkets(),
    core.property.counts(market.id),
  ]);
  if (!agency || agency.countryId !== market.id) notFound();

  const cards = await core.property.listPublished(market.id, { agencyId: agency.id });
  const money: MoneySpec = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };

  return {
    market,
    markets: toMarketOptions(markets),
    counts,
    agency,
    listings: cards.map((card) => toListingSummary(card, money, market.code)),
  };
};
