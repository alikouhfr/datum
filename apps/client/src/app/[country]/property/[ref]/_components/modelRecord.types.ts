import type { PropertyCard } from "@datum/core";

export type ModelRecordProps = {
  card: PropertyCard;
  authorName: string | null;
  processedAt: string | null;
};
