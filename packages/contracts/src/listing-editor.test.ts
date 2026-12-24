import { describe, expect, it } from "vitest";
import {
  listingBasicsInputSchema,
  listingLocationInputSchema,
  listingPricingInputSchema,
  listingSpecsInputSchema,
  parseInventoryFilters,
} from "./listing-editor";

describe("listing basics input", () => {
  it("trims the address and drops blank optional text to undefined", () => {
    const parsed = listingBasicsInputSchema.parse({
      streetAddress: "  No. 9, Punak 5th Square ",
      neighborhood: "   ",
      unitLabel: "",
      postalCode: " 1234567890 ",
      dealType: "SALE",
    });
    expect(parsed).toEqual({
      streetAddress: "No. 9, Punak 5th Square",
      neighborhood: undefined,
      unitLabel: undefined,
      postalCode: "1234567890",
      dealType: "SALE",
    });
  });

  it("rejects a short address and an unknown deal type", () => {
    expect(listingBasicsInputSchema.safeParse({ streetAddress: "No", dealType: "SALE" }).success).toBe(false);
    expect(
      listingBasicsInputSchema.safeParse({ streetAddress: "No. 9, Punak", dealType: "BARTER" }).success,
    ).toBe(false);
  });
});

describe("listing location and specs input", () => {
  it("coerces numeric strings and leaves optional ints undefined when blank", () => {
    const location = listingLocationInputSchema.parse({
      districtId: "4f0a1a19-9c1e-4a45-8a7d-111111111111",
      latitude: "35.7672",
      longitude: "51.3735",
      pinAccuracy: "EXACT",
      metroName: "",
      metroWalkMin: "",
      metroDistanceM: "550",
    });
    expect(location.metroWalkMin).toBeUndefined();
    expect(location.metroDistanceM).toBe(550);
    expect(location.latitude).toBeCloseTo(35.7672, 4);

    const specs = listingSpecsInputSchema.parse({
      areaM2: "185",
      bedrooms: "3",
      bathrooms: "2",
      floor: "",
      floorsTotal: "6",
      builtYear: "",
      parking: "2",
      storage: "1",
      facing: "South",
    });
    expect(specs).toMatchObject({ areaM2: 185, bedrooms: 3, parking: 2, facing: "South" });
    expect(specs.floor).toBeUndefined();
    expect(specs.floorsTotal).toBe(6);
  });

  it("rejects a floor above the total number of floors", () => {
    const result = listingSpecsInputSchema.safeParse({
      areaM2: "100",
      bedrooms: "2",
      bathrooms: "1",
      floor: "7",
      floorsTotal: "6",
      parking: "0",
      storage: "0",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["floor"]);
    }
  });
});

describe("listing pricing input by deal type", () => {
  const base = {
    priceAmount: null,
    depositAmount: null,
    rentAmount: null,
    serviceChargeAmount: null,
    exchangeNote: null,
  } as const;

  it("requires a price for sale and pre-sale", () => {
    expect(listingPricingInputSchema.safeParse({ ...base, dealType: "SALE" }).success).toBe(false);
    expect(listingPricingInputSchema.safeParse({ ...base, dealType: "SALE", priceAmount: "0" }).success).toBe(false);
    expect(
      listingPricingInputSchema.safeParse({ ...base, dealType: "PRE_SALE", priceAmount: "17800000000" }).success,
    ).toBe(true);
  });

  it("rent needs a deposit and accepts a full deposit without monthly rent", () => {
    expect(listingPricingInputSchema.safeParse({ ...base, dealType: "RENT" }).success).toBe(false);
    expect(
      listingPricingInputSchema.safeParse({ ...base, dealType: "RENT", depositAmount: "500000000" }).success,
    ).toBe(true);
    expect(
      listingPricingInputSchema.safeParse({
        ...base,
        dealType: "RENT",
        depositAmount: "500000000",
        rentAmount: "30000000",
      }).success,
    ).toBe(true);
  });

  it("exchange needs a note and lets the cash difference be empty", () => {
    expect(listingPricingInputSchema.safeParse({ ...base, dealType: "EXCHANGE", priceAmount: "2400000000" }).success).toBe(false);
    expect(
      listingPricingInputSchema.safeParse({
        ...base,
        dealType: "EXCHANGE",
        exchangeNote: "  Two-bedroom in Vanak with one parking space  ",
        priceAmount: "2400000000",
      }).success,
    ).toBe(true);
    const straight = listingPricingInputSchema.parse({
      ...base,
      dealType: "EXCHANGE",
      exchangeNote: "Straight swap for a smaller unit in the same district",
    });
    expect(straight.priceAmount).toBeNull();
  });

  it("rejects non-digit minor amounts", () => {
    expect(
      listingPricingInputSchema.safeParse({ ...base, dealType: "SALE", priceAmount: "17,800,000,000" }).success,
    ).toBe(false);
  });
});

describe("inventory filters parser", () => {
  it("keeps valid values and drops junk", () => {
    expect(
      parseInventoryFilters({
        status: "draft",
        deal: "EXCHANGE",
        district: " district-2 ",
        q: "  Sarv ",
      }),
    ).toEqual({ status: "DRAFT", deal: "EXCHANGE", district: "district-2", q: "Sarv" });
    expect(parseInventoryFilters({ status: "live", deal: "BARTER", q: "   " })).toEqual({});
  });
});
