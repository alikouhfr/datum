import { describe, expect, it } from "vitest";
import { evaluatePublishReadiness } from "./publishChecks";
import type { PublishCandidate } from "./publishChecks";

const base: PublishCandidate = {
  streetAddress: "No. 12, Sarv-e Gharbi Alley",
  dealType: "SALE",
  districtId: "district-id",
  latitude: 35.7672,
  longitude: 51.3735,
  areaM2: 185,
  bedrooms: 3,
  bathrooms: 2,
  priceAmount: 17_800_000_000n,
  depositAmount: null,
  exchangeNote: null,
  photoCount: 2,
};

const failed = (candidate: PublishCandidate): string[] =>
  evaluatePublishReadiness(candidate)
    .filter((check) => !check.ok)
    .map((check) => check.key);

describe("publish readiness", () => {
  it("passes a complete sale listing", () => {
    expect(failed(base)).toEqual([]);
  });

  it("blocks on the pin, the photo and the district", () => {
    expect(failed({ ...base, latitude: null })).toEqual(["location"]);
    expect(failed({ ...base, photoCount: 0 })).toEqual(["media"]);
    expect(failed({ ...base, districtId: null })).toEqual(["location"]);
  });

  it("rent needs a deposit and allows a full deposit without monthly rent", () => {
    expect(failed({ ...base, dealType: "RENT", priceAmount: null, depositAmount: null })).toEqual(["pricing"]);
    expect(
      failed({ ...base, dealType: "RENT", priceAmount: null, depositAmount: 500_000_000n, exchangeNote: null }),
    ).toEqual([]);
  });

  it("exchange needs a note but not a cash difference", () => {
    expect(
      failed({ ...base, dealType: "EXCHANGE", priceAmount: null, exchangeNote: "  " }),
    ).toEqual(["pricing"]);
    expect(
      failed({ ...base, dealType: "EXCHANGE", priceAmount: null, exchangeNote: "Swap for a two-bedroom in Vanak" }),
    ).toEqual([]);
  });

  it("reports every blocker at once", () => {
    expect(
      failed({
        ...base,
        streetAddress: "  ",
        dealType: "SALE",
        priceAmount: 0n,
        latitude: null,
        photoCount: 0,
      }),
    ).toEqual(["basics", "location", "pricing", "media"]);
  });
});
