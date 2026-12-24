import { describe, expect, it } from "vitest";
import { countrySchema } from "./country";
import { buildOpenApiDocument } from "./openapi-document";
import { parsePropertyFilters, propertyDtoSchema } from "./property";

const iran = {
  code: "ir",
  name: "Iran",
  currency: "IRT",
  currencyLabel: "Toman",
  currencyMinorUnits: 0,
  defaultLocale: "fa-IR",
  direction: "RTL",
  enabledDealTypes: ["SALE", "RENT", "PRE_SALE", "EXCHANGE"],
  mapProvider: null,
  isActive: true,
  position: 1,
};

const listing = {
  ref: "D-1042",
  dealType: "SALE",
  status: "PUBLISHED",
  streetAddress: "No. 12, Sarv-e Gharbi Alley",
  neighborhood: "Saadat Abad",
  district: { name: "District 2", number: 2 },
  city: { name: "Tehran", slug: "tehran" },
  country: "ir",
  areaM2: 185,
  bedrooms: 3,
  bathrooms: 2,
  floor: 3,
  floorsTotal: 6,
  builtYear: 2019,
  currency: "IRT",
  priceAmount: "17800000000",
  depositAmount: null,
  rentAmount: null,
  pricePerM2Amount: "96200000",
  exchangeNote: null,
  pinAccuracy: "EXACT",
  latitude: 35.7672,
  longitude: 51.3735,
  metroName: "Sarv",
  metroWalkMin: 7,
  metroDistanceM: 550,
  modelStatus: "READY",
  agency: { name: "Daneshvar Properties", slug: "daneshvar-properties", status: "VERIFIED" },
};

describe("countrySchema", () => {
  it("accepts a market row", () => {
    expect(countrySchema.parse(iran).currency).toBe("IRT");
  });

  it("rejects malformed market rows", () => {
    expect(countrySchema.safeParse({ ...iran, code: "IR" }).success).toBe(false);
    expect(countrySchema.safeParse({ ...iran, currency: "irtt" }).success).toBe(false);
    expect(countrySchema.safeParse({ ...iran, currencyMinorUnits: 4 }).success).toBe(false);
    expect(countrySchema.safeParse({ ...iran, enabledDealTypes: [] }).success).toBe(false);
  });
});

describe("propertyDtoSchema", () => {
  it("accepts a listing with string minor units", () => {
    const parsed = propertyDtoSchema.parse(listing);
    expect(parsed.priceAmount).toBe("17800000000");
    expect(parsed.agency.status).toBe("VERIFIED");
  });

  it("rejects a non-integer amount or a bad reference", () => {
    expect(propertyDtoSchema.safeParse({ ...listing, priceAmount: "17800000000.5" }).success).toBe(false);
    expect(propertyDtoSchema.safeParse({ ...listing, ref: "1042" }).success).toBe(false);
    expect(propertyDtoSchema.safeParse({ ...listing, areaM2: 0 }).success).toBe(false);
  });
});

describe("parsePropertyFilters", () => {
  it("reads deal, area, price, bedrooms, model and sort", () => {
    expect(
      parsePropertyFilters({
        deal: "exchange",
        district: "vanak",
        q: "  Sarv-e Gharbi  ",
        minArea: "120",
        maxArea: "200",
        minPrice: "10000000000",
        bedrooms: "3",
        model: "true",
        sort: "ppsqm-asc",
      }),
    ).toEqual({
      deal: "EXCHANGE",
      district: "vanak",
      q: "Sarv-e Gharbi",
      minArea: 120,
      maxArea: 200,
      minPrice: "10000000000",
      bedrooms: 3,
      model: true,
      sort: "ppsqm-asc",
    });
  });

  it("drops unknown or malformed values instead of throwing", () => {
    expect(
      parsePropertyFilters({ deal: "lease", minArea: "-4", minPrice: "1e9", bedrooms: "2.5", sort: "random" }),
    ).toEqual({});
  });
});

describe("openapi document", () => {
  it("converts every schema the Java adapter needs", () => {
    const doc = buildOpenApiDocument();
    expect(Object.keys(doc.components.schemas)).toEqual([
      "Country",
      "Property",
      "PropertyFilters",
      "InquiryInput",
      "ErrorEnvelope",
      "ErrorCode",
    ]);
    expect(doc.components.schemas.Country.type).toBe("object");
    expect(doc.info.version).toBe("0.1.0");
  });
});
