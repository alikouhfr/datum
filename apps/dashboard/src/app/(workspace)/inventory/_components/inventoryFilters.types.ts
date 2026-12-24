import type { DealType, InventoryFilters } from "@datum/contracts";
import type { DistrictOption } from "@datum/core";

export type InventoryFiltersProps = {
  filters: InventoryFilters;
  districts: DistrictOption[];
  enabledDeals: DealType[];
};
