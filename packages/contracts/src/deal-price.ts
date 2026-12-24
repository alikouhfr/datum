import type { DealType } from "./enums";
import { formatMoney } from "./money";

export type MoneySpec = {
  minorUnits: number;
  label: string;
};

export type DealPriceInput = {
  dealType: DealType;
  priceAmount?: bigint | number | null;
  pricePerM2Amount?: bigint | number | null;
  depositAmount?: bigint | number | null;
  rentAmount?: bigint | number | null;
  exchangeNote?: string | null;
  money: MoneySpec;
};

export type DealPriceLines = {
  primary: string;
  secondary: string | null;
};

// Rules from docs/proposal/01-schema.prisma:
//   SALE / PRE_SALE  → price and price per m²
//   RENT             → deposit, optional monthly; no monthly means a full deposit (رهن کامل)
//   EXCHANGE         → cash difference (0 or absent = straight swap), never a price per m²
export const dealPriceLines = ({
  dealType,
  priceAmount,
  pricePerM2Amount,
  depositAmount,
  rentAmount,
  exchangeNote,
  money,
}: DealPriceInput): DealPriceLines => {
  const fmt = (amount: bigint | number) =>
    formatMoney({ amount, minorUnits: money.minorUnits, label: money.label });

  if (dealType === "EXCHANGE") {
    const hasDifference = priceAmount != null && Number(priceAmount) > 0;
    const note = exchangeNote?.trim();
    return {
      primary: hasDifference ? `Exchange · ${fmt(priceAmount)} difference` : "Exchange · straight swap",
      secondary: note ? note : null,
    };
  }

  if (dealType === "RENT") {
    const hasMonthly = rentAmount != null && Number(rentAmount) > 0;
    if (depositAmount != null) {
      return {
        primary: `Deposit ${fmt(depositAmount)}`,
        secondary: hasMonthly && rentAmount != null ? `${fmt(rentAmount)} / month` : "No monthly payment",
      };
    }
    return hasMonthly && rentAmount != null
      ? { primary: `${fmt(rentAmount)} / month`, secondary: null }
      : { primary: "Rent on request", secondary: null };
  }

  const primary = priceAmount != null ? fmt(priceAmount) : "Price on request";
  const secondary = pricePerM2Amount != null ? `${fmt(pricePerM2Amount)} / m²` : null;
  return { primary, secondary };
};

export type CompactDealPriceLines = {
  price: string;
  priceSub: string | null;
};

// The ledger-row form: compact B/M amounts, short deal labels.
export const compactDealPriceLines = ({
  dealType,
  priceAmount,
  pricePerM2Amount,
  depositAmount,
  rentAmount,
  money,
}: DealPriceInput): CompactDealPriceLines => {
  const fmt = (amount: bigint | number) =>
    formatMoney({ amount, minorUnits: money.minorUnits, label: money.label, compact: true });

  if (dealType === "EXCHANGE") {
    const hasDifference = priceAmount != null && Number(priceAmount) > 0;
    return {
      price: "Exchange",
      priceSub: hasDifference ? `${fmt(priceAmount)} difference` : "Straight swap",
    };
  }

  if (dealType === "RENT") {
    const hasMonthly = rentAmount != null && Number(rentAmount) > 0;
    if (depositAmount != null) {
      return {
        price: fmt(depositAmount),
        priceSub: hasMonthly && rentAmount != null ? `${fmt(rentAmount)} / mo` : "No monthly payment",
      };
    }
    return hasMonthly && rentAmount != null
      ? { price: `${fmt(rentAmount)} / mo`, priceSub: null }
      : { price: "—", priceSub: null };
  }

  return {
    price: priceAmount != null ? fmt(priceAmount) : "—",
    priceSub: pricePerM2Amount != null ? `${fmt(pricePerM2Amount)} / m²` : null,
  };
};
