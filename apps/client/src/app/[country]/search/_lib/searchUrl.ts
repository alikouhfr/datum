import { majorToMinorText } from "@datum/contracts";
import type { PropertyFilters } from "@datum/contracts";
import type { PriceMajor } from "./searchData";

export const parseCount = (text: string): number | undefined => {
  const cleaned = text.trim();
  if (!/^\d+$/.test(cleaned)) return undefined;
  const value = Number(cleaned);
  return value > 0 ? value : undefined;
};

// Canonical URL for the search page: only non-default values are written, prices are
// converted from typed major units to minor unit digits.
export const buildSearchHref = (
  marketCode: string,
  filters: PropertyFilters,
  price: PriceMajor,
  minorUnits: number,
): string => {
  const params = new URLSearchParams();
  if (filters.deal) params.set("deal", filters.deal);
  if (filters.district) params.set("district", filters.district);
  if (filters.q) params.set("q", filters.q);
  if (filters.minArea != null) params.set("minArea", String(filters.minArea));
  if (filters.maxArea != null) params.set("maxArea", String(filters.maxArea));

  const minPrice = price.min.trim() === "" ? null : majorToMinorText(price.min, minorUnits);
  const maxPrice = price.max.trim() === "" ? null : majorToMinorText(price.max, minorUnits);
  if (minPrice && minPrice !== "0") params.set("minPrice", minPrice);
  if (maxPrice && maxPrice !== "0") params.set("maxPrice", maxPrice);

  if (filters.bedrooms != null) params.set("bedrooms", String(filters.bedrooms));
  if (filters.model) params.set("model", "1");
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);

  const query = params.toString();
  return `/${marketCode}/search${query ? `?${query}` : ""}`;
};
