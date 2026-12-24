import { getCore } from "./core";
import type { Market } from "@datum/core";

export const listMarkets = (): Promise<Market[]> => getCore().country.listActiveMarkets();

export const getMarketByCode = (code: string): Promise<Market | null> =>
  getCore().country.getMarket(code);
