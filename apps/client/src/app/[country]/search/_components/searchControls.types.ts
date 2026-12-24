import type { PropertyFilters } from "@datum/contracts";
import type { DistrictOption } from "@datum/core";
import type { FilterOption, PriceMajor, SortOption } from "../_lib/searchData";

export type SearchControlsProps = {
  marketCode: string;
  currencyLabel: string;
  minorUnits: number;
  filters: PropertyFilters;
  districts: DistrictOption[];
  dealOptions: FilterOption[];
  sortOptions: SortOption[];
  priceMajor: PriceMajor;
  hasActiveFilters: boolean;
};
