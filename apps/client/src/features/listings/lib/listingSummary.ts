import { compactDealPriceLines } from "@datum/contracts";
import type { MoneySpec } from "@datum/contracts";
import type { PropertyCard } from "@datum/core";
import type { ListingSummary } from "../types";
import { listingSub } from "./listingFormat";

export const toListingSummary = (
  listing: PropertyCard,
  money: MoneySpec,
  marketCode: string,
): ListingSummary => {
  const lines = compactDealPriceLines({
    dealType: listing.dealType,
    priceAmount: listing.priceAmount,
    pricePerM2Amount: listing.pricePerM2Amount,
    depositAmount: listing.depositAmount,
    rentAmount: listing.rentAmount,
    exchangeNote: listing.exchangeNote,
    money,
  });
  return {
    ref: listing.ref,
    href: `/${marketCode}/property/${listing.ref}`,
    title: listing.streetAddress,
    sub: listingSub(listing),
    area: `${listing.areaM2} m²`,
    price: lines.price,
    priceSub: lines.priceSub,
  };
};
