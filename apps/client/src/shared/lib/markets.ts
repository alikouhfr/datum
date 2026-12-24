import { cache } from "react";
import type { Market } from "@datum/core";
import { getCore } from "./core";

export const listMarkets = (): Promise<Market[]> => getCore().country.listActiveMarkets();

// Request-scoped cache: the market layout and the page under it ask for the same row.
export const getMarketByCode: (code: string) => Promise<Market | null> = cache(
  async (code: string): Promise<Market | null> => getCore().country.getMarket(code),
);
