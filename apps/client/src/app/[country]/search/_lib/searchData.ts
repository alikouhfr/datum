import { notFound } from "next/navigation";
import { compactDealPriceLines, minorToMajorText, parsePropertyFilters } from "@datum/contracts";
import type { MoneySpec, PropertyFilters, PropertySort } from "@datum/contracts";
import type { CountryInventoryCounts, DistrictOption, Market } from "@datum/core";
import type { MapPin } from "@datum/maps";
import { toListingSummary } from "@/features/listings";
import type { ListingSummary } from "@/features/listings";
import { toMarketOptions } from "@/features/market";
import type { MarketOption } from "@/features/market";
import { getCore } from "@/shared/lib/core";
import { DEAL_LABELS, DEAL_ORDER } from "@/shared/lib/dealLabels";
import { getMarketByCode, listMarkets } from "@/shared/lib/markets";

export type FilterOption = { value: string; label: string };
export type SortOption = { value: PropertySort; label: string };
export type PriceMajor = { min: string; max: string };

export type SearchData = {
  market: Market;
  markets: MarketOption[];
  filters: PropertyFilters;
  counts: CountryInventoryCounts;
  listings: ListingSummary[];
  pins: MapPin[];
  districts: DistrictOption[];
  dealOptions: FilterOption[];
  sortOptions: SortOption[];
  priceMajor: PriceMajor;
  hasActiveFilters: boolean;
};

const SORT_OPTIONS: SortOption[] = [
  { value: "newest", label: "Newest first" },
  { value: "ppsqm-asc", label: "Price per m², low to high" },
  { value: "area-desc", label: "Largest area" },
  { value: "model-first", label: "Model first" },
];

const anyFilterSet = (filters: PropertyFilters): boolean =>
  Boolean(
    filters.deal ||
      filters.district ||
      filters.q ||
      filters.minArea != null ||
      filters.maxArea != null ||
      filters.minPrice != null ||
      filters.maxPrice != null ||
      filters.bedrooms != null ||
      filters.model ||
      (filters.sort && filters.sort !== "newest"),
  );

export const loadSearchData = async (
  code: string,
  raw: Record<string, string | string[] | undefined> | undefined,
): Promise<SearchData> => {
  const market = await getMarketByCode(code);
  if (!market) notFound();

  const core = getCore();
  const filters = parsePropertyFilters(raw ?? {});
  const [result, districts, counts, markets] = await Promise.all([
    core.property.search(market.id, filters),
    core.property.districts(market.id),
    core.property.counts(market.id),
    listMarkets(),
  ]);

  const money: MoneySpec = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };
  const listings = result.listings.map((card) => toListingSummary(card, money, market.code));
  const pins: MapPin[] = result.listings.flatMap((card) => {
    if (card.latitude == null || card.longitude == null) return [];
    const lines = compactDealPriceLines({
      dealType: card.dealType,
      priceAmount: card.priceAmount,
      pricePerM2Amount: card.pricePerM2Amount,
      depositAmount: card.depositAmount,
      rentAmount: card.rentAmount,
      exchangeNote: card.exchangeNote,
      money,
    });
    return [
      {
        ref: card.ref,
        lng: card.longitude,
        lat: card.latitude,
        label: `${card.ref} · ${card.streetAddress}`,
        tag: `${card.ref} · ${lines.price}`,
      },
    ];
  });

  return {
    market,
    markets: toMarketOptions(markets),
    filters,
    counts,
    listings,
    pins,
    districts,
    dealOptions: [
      { value: "ALL", label: "All" },
      ...DEAL_ORDER.filter((deal) => market.enabledDealTypes.includes(deal)).map((deal) => ({
        value: deal,
        label: DEAL_LABELS[deal],
      })),
    ],
    sortOptions: SORT_OPTIONS,
    priceMajor: {
      min: filters.minPrice ? minorToMajorText(filters.minPrice, market.currencyMinorUnits) : "",
      max: filters.maxPrice ? minorToMajorText(filters.maxPrice, market.currencyMinorUnits) : "",
    },
    hasActiveFilters: anyFilterSet(filters),
  };
};
