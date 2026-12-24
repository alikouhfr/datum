import type { Market, PropertyCard } from "@datum/core";
import type { ListingSummary } from "@/features/listings";

export type FeaturedListingProps = {
  market: Market;
  card: PropertyCard;
  summary: ListingSummary;
};
