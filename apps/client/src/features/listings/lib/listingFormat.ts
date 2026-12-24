import type { PropertyCard } from "@datum/core";

export const floorLabel = (listing: Pick<PropertyCard, "floor" | "floorsTotal">): string | null =>
  listing.floor != null && listing.floorsTotal != null
    ? `floor ${listing.floor} of ${listing.floorsTotal}`
    : null;

// The ledger subtitle: neighbourhood, district number, floor, beds, baths.
export const listingSub = (listing: PropertyCard): string => {
  const place = listing.neighborhood
    ? `${listing.neighborhood}${listing.districtNumber != null ? `, D${listing.districtNumber}` : ""}`
    : listing.districtName;
  return [
    place,
    floorLabel(listing),
    `${listing.bedrooms} bed`,
    `${listing.bathrooms} bath`,
  ]
    .filter(Boolean)
    .join(" · ");
};
