import type { DealType } from "@datum/contracts";

export const DEAL_LABELS: Record<DealType, string> = {
  SALE: "Sale",
  RENT: "Rent",
  PRE_SALE: "Pre-sale",
  EXCHANGE: "Exchange",
};

export const DEAL_ORDER: DealType[] = ["SALE", "RENT", "PRE_SALE", "EXCHANGE"];
