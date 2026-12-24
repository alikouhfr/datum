import { describe, expect, it } from "vitest";
import type { PropertyCard } from "../ports/property-repository";
import { sortPropertyCards } from "./propertySort";

const card = (overrides: Partial<PropertyCard>): PropertyCard => ({
  id: "id",
  ref: "D-1000",
  streetAddress: "Street",
  neighborhood: null,
  districtName: "District 1",
  districtNumber: 1,
  cityName: "Tehran",
  status: "PUBLISHED",
  dealType: "SALE",
  areaM2: 100,
  bedrooms: 2,
  bathrooms: 1,
  floor: 1,
  floorsTotal: 4,
  builtYear: 2010,
  parking: 1,
  storage: 1,
  facing: "South",
  latitude: null,
  longitude: null,
  pinAccuracy: "EXACT",
  metroName: null,
  metroWalkMin: null,
  metroDistanceM: null,
  metroLat: null,
  metroLng: null,
  currency: "IRT",
  priceAmount: null,
  depositAmount: null,
  rentAmount: null,
  pricePerM2Amount: null,
  serviceChargeAmount: null,
  exchangeNote: null,
  modelStatus: null,
  modelFileName: null,
  modelSizeBytes: null,
  modelRevision: null,
  modelTriangles: null,
  modelLevelsCount: null,
  modelFailureReason: null,
  agencyName: "Agency",
  agencySlug: "agency",
  agencyStatus: "VERIFIED",
  agentName: null,
  publishedAt: new Date("2025-12-20T10:00:00+03:30"),
  updatedAt: new Date("2025-12-20T10:00:00+03:30"),
  ...overrides,
});

describe("sortPropertyCards", () => {
  it("price per m² ascending puts rows without a per-m² price last (exchange, rent)", () => {
    const ordered = sortPropertyCards(
      [
        card({ ref: "D-1", pricePerM2Amount: 120_000_000n }),
        card({ ref: "D-2", dealType: "EXCHANGE", pricePerM2Amount: null }),
        card({ ref: "D-3", pricePerM2Amount: 90_000_000n }),
        card({ ref: "D-4", dealType: "RENT", pricePerM2Amount: null }),
      ],
      "ppsqm-asc",
    );
    expect(ordered.map((entry) => entry.ref)).toEqual(["D-3", "D-1", "D-4", "D-2"]);
    expect(ordered.slice(-2).every((entry) => entry.pricePerM2Amount === null)).toBe(true);
  });

  it("model-first keeps READY models in front and orders the rest newest first", () => {
    const ordered = sortPropertyCards(
      [
        card({ ref: "D-1", modelStatus: null, publishedAt: new Date("2025-12-22T10:00:00+03:30") }),
        card({ ref: "D-2", modelStatus: "READY", publishedAt: new Date("2025-12-10T10:00:00+03:30") }),
        card({ ref: "D-3", modelStatus: "FAILED", publishedAt: new Date("2025-12-21T10:00:00+03:30") }),
        card({ ref: "D-4", modelStatus: "READY", publishedAt: new Date("2025-12-18T10:00:00+03:30") }),
      ],
      "model-first",
    );
    expect(ordered.map((entry) => entry.ref)).toEqual(["D-4", "D-2", "D-1", "D-3"]);
  });

  it("area-desc sorts largest first and breaks ties newest, then ref", () => {
    const ordered = sortPropertyCards(
      [
        card({ ref: "D-1", areaM2: 120 }),
        card({ ref: "D-3", areaM2: 200 }),
        card({ ref: "D-2", areaM2: 120, publishedAt: new Date("2025-12-22T10:00:00+03:30") }),
      ],
      "area-desc",
    );
    expect(ordered.map((entry) => entry.ref)).toEqual(["D-3", "D-2", "D-1"]);
  });

  it("newest is the default and uses publishedAt then ref descending", () => {
    const ordered = sortPropertyCards([
      card({ ref: "D-1", publishedAt: new Date("2025-12-21T10:00:00+03:30") }),
      card({ ref: "D-3", publishedAt: new Date("2025-12-22T10:00:00+03:30") }),
      card({ ref: "D-2", publishedAt: new Date("2025-12-22T10:00:00+03:30") }),
    ]);
    expect(ordered.map((entry) => entry.ref)).toEqual(["D-3", "D-2", "D-1"]);
  });
});
