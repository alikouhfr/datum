import type { Market, PropertyCard } from "@datum/core";
import type { MapPin, MetroPoint } from "@datum/maps";

export type LocationPanelProps = {
  market: Market;
  card: PropertyCard;
  pins: MapPin[];
  metro: MetroPoint | null;
};
