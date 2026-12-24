import type { MapPin } from "@datum/maps";
import type { ListingSummary } from "@/features/listings";

export type SearchExplorerProps = {
  listings: ListingSummary[];
  pins: MapPin[];
  marketName: string;
};
