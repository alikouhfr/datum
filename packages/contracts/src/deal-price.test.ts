import { describe, expect, it } from "vitest";
import { compactDealPriceLines, dealPriceLines } from "./deal-price";

const toman = { minorUnits: 0, label: "Toman" };

describe("dealPriceLines", () => {
  it("sale shows price and price per m²", () => {
    expect(
      dealPriceLines({
        dealType: "SALE",
        priceAmount: 17_800_000_000,
        pricePerM2Amount: 96_200_000,
        money: toman,
      }),
    ).toEqual({ primary: "17,800,000,000 Toman", secondary: "96,200,000 Toman / m²" });
  });

  it("pre-sale reads like a sale", () => {
    expect(dealPriceLines({ dealType: "PRE_SALE", priceAmount: 9_400_000_000, money: toman }).primary).toBe(
      "9,400,000,000 Toman",
    );
  });

  it("rent with a deposit and a monthly payment", () => {
    expect(
      dealPriceLines({
        dealType: "RENT",
        depositAmount: 4_200_000_000,
        rentAmount: 38_000_000,
        money: toman,
      }),
    ).toEqual({ primary: "Deposit 4,200,000,000 Toman", secondary: "38,000,000 Toman / month" });
  });

  it("full deposit (رهن کامل) has no monthly payment", () => {
    expect(dealPriceLines({ dealType: "RENT", depositAmount: 6_000_000_000, money: toman })).toEqual({
      primary: "Deposit 6,000,000,000 Toman",
      secondary: "No monthly payment",
    });
    expect(
      dealPriceLines({ dealType: "RENT", depositAmount: 6_000_000_000, rentAmount: 0, money: toman }).secondary,
    ).toBe("No monthly payment");
  });

  it("rent without a deposit quotes the monthly", () => {
    expect(dealPriceLines({ dealType: "RENT", rentAmount: 38_000_000, money: toman })).toEqual({
      primary: "38,000,000 Toman / month",
      secondary: null,
    });
  });

  it("exchange shows a difference or a straight swap, plus the note", () => {
    expect(
      dealPriceLines({
        dealType: "EXCHANGE",
        priceAmount: 2_400_000_000,
        exchangeNote: "Will accept a two-bedroom unit in District 2.",
        money: toman,
      }),
    ).toEqual({
      primary: "Exchange · 2,400,000,000 Toman difference",
      secondary: "Will accept a two-bedroom unit in District 2.",
    });
    expect(dealPriceLines({ dealType: "EXCHANGE", money: toman }).primary).toBe("Exchange · straight swap");
    expect(dealPriceLines({ dealType: "EXCHANGE", priceAmount: 0, money: toman }).primary).toBe(
      "Exchange · straight swap",
    );
  });
});

describe("compactDealPriceLines (ledger rows)", () => {
  it("sale rows show compact price and per-m²", () => {
    expect(
      compactDealPriceLines({
        dealType: "SALE",
        priceAmount: 17_800_000_000,
        pricePerM2Amount: 96_200_000,
        money: toman,
      }),
    ).toEqual({ price: "17.8 B", priceSub: "96.2 M / m²" });
  });

  it("rent rows show the deposit and either the monthly or the full-deposit note", () => {
    expect(
      compactDealPriceLines({ dealType: "RENT", depositAmount: 4_200_000_000, rentAmount: 38_000_000, money: toman }),
    ).toEqual({ price: "4.2 B", priceSub: "38 M / mo" });
    expect(compactDealPriceLines({ dealType: "RENT", depositAmount: 6_000_000_000, money: toman })).toEqual({
      price: "6 B",
      priceSub: "No monthly payment",
    });
  });

  it("exchange rows read Exchange with the difference or swap", () => {
    expect(compactDealPriceLines({ dealType: "EXCHANGE", priceAmount: 2_400_000_000, money: toman })).toEqual({
      price: "Exchange",
      priceSub: "2.4 B difference",
    });
    expect(compactDealPriceLines({ dealType: "EXCHANGE", money: toman })).toEqual({
      price: "Exchange",
      priceSub: "Straight swap",
    });
  });

  it("uses the market's two-decimal currency when given TRY", () => {
    expect(
      compactDealPriceLines({
        dealType: "SALE",
        priceAmount: 12_500_000_00,
        money: { minorUnits: 2, label: "TRY" },
      }),
    ).toEqual({ price: "12.5 M", priceSub: null });
  });
});
