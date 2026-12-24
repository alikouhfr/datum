import type { Market } from "@datum/core";
import type { MarketOption } from "@/features/market";

export type MarketHeaderActive = "overview" | "search";

export type MarketHeaderProps = {
  market: Market;
  markets: MarketOption[];
  active?: MarketHeaderActive;
};
