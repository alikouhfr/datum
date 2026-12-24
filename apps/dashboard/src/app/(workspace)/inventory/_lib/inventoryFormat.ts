import { dealPriceLines, formatMoney } from "@datum/contracts";
import type { InventoryRow, WorkspaceIdentity } from "@datum/core";

export type InventoryPriceLines = {
  primary: string;
  secondary: string | null;
};

// The Deal column already names the deal type, so an exchange shows its cash difference or
// "Straight swap" without repeating "Exchange"; the other deal types reuse the contract rules.
export const inventoryPriceLines = (row: InventoryRow, identity: WorkspaceIdentity): InventoryPriceLines => {
  if (row.dealType === "EXCHANGE") {
    const amount = row.priceAmount;
    if (amount != null && amount > 0n) {
      return {
        primary: `${formatMoney({ amount, minorUnits: identity.currencyMinorUnits, label: identity.currencyLabel })} difference`,
        secondary: null,
      };
    }
    return { primary: "Straight swap", secondary: null };
  }
  return dealPriceLines({
    dealType: row.dealType,
    priceAmount: row.priceAmount,
    depositAmount: row.depositAmount,
    rentAmount: row.rentAmount,
    exchangeNote: row.exchangeNote,
    money: { minorUnits: identity.currencyMinorUnits, label: identity.currencyLabel },
  });
};
