import type { DealType } from "@datum/contracts";
import type { DistrictOption } from "@datum/core";

export type NewListingFormProps = {
  districts: DistrictOption[];
  enabledDeals: DealType[];
};
