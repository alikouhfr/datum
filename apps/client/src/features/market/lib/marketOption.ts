import type { Market } from "@datum/core";
import type { MarketOption } from "../types";

export const toMarketOptions = (markets: Market[]): MarketOption[] =>
  markets.map((market) => ({
    code: market.code,
    name: market.name,
    currency: market.currency,
    currencyLabel: market.currencyLabel,
  }));
