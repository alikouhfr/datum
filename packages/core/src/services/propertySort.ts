import type { PropertySort } from "@datum/contracts";
import type { PropertyCard } from "../ports/property-repository";

const publishedTime = (card: PropertyCard): number =>
  card.publishedAt ? card.publishedAt.getTime() : 0;

const byNewest = (a: PropertyCard, b: PropertyCard): number =>
  publishedTime(b) - publishedTime(a) || b.ref.localeCompare(a.ref);

// Null amounts sort last: an exchange has no price per m², a rent has no sale price.
const compareNullable = (a: bigint | null, b: bigint | null): number => {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
};

export const sortPropertyCards = (
  cards: PropertyCard[],
  sort: PropertySort = "newest",
): PropertyCard[] => {
  const list = [...cards];
  if (sort === "ppsqm-asc") {
    return list.sort((a, b) => compareNullable(a.pricePerM2Amount, b.pricePerM2Amount) || byNewest(a, b));
  }
  if (sort === "area-desc") {
    return list.sort((a, b) => b.areaM2 - a.areaM2 || byNewest(a, b));
  }
  if (sort === "model-first") {
    return list.sort(
      (a, b) => Number(b.modelStatus === "READY") - Number(a.modelStatus === "READY") || byNewest(a, b),
    );
  }
  return list.sort(byNewest);
};
