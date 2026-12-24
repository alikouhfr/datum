import type { DealType } from "@datum/contracts";

// What blocks Publish on the listing editor. Pure rules so the editor checklist, the
// publish action and the tests all read the same list.

export type PublishCandidate = {
  streetAddress: string;
  dealType: DealType;
  districtId: string | null;
  latitude: number | null;
  longitude: number | null;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  priceAmount: bigint | null;
  depositAmount: bigint | null;
  exchangeNote: string | null;
  photoCount: number;
};

export type PublishCheck = {
  key: "basics" | "location" | "specs" | "pricing" | "media";
  label: string;
  ok: boolean;
  detail: string;
};

const positive = (amount: bigint | null): boolean => amount != null && amount > 0n;

const pricingVerdict = (candidate: PublishCandidate): { ok: boolean; detail: string } => {
  if (candidate.dealType === "SALE" || candidate.dealType === "PRE_SALE") {
    const ok = positive(candidate.priceAmount) && candidate.areaM2 > 0;
    return {
      ok,
      detail: ok
        ? "Sale price set; price per m² is derived from the area."
        : "A sale price is required before publishing.",
    };
  }
  if (candidate.dealType === "RENT") {
    const ok = positive(candidate.depositAmount);
    return {
      ok,
      detail: ok
        ? "Deposit set. A missing monthly rent reads as a full deposit (رهن کامل)."
        : "A deposit is required before publishing.",
    };
  }
  const ok = (candidate.exchangeNote ?? "").trim().length >= 3;
  return {
    ok,
    detail: ok
      ? "Exchange terms written; the cash difference can be empty for a straight swap."
      : "Describe what the owner will accept in exchange.",
  };
};

export const evaluatePublishReadiness = (candidate: PublishCandidate): PublishCheck[] => {
  const pricing = pricingVerdict(candidate);

  return [
    {
      key: "basics",
      label: "Street address and deal type",
      ok: candidate.streetAddress.trim().length >= 3,
      detail: "The address on the listing header.",
    },
    {
      key: "location",
      label: "Entrance pin and district",
      ok: candidate.latitude != null && candidate.longitude != null && Boolean(candidate.districtId),
      detail: "Drop the pin on the map and choose the district so buyers can find the building.",
    },
    {
      key: "specs",
      label: "Measured facts",
      ok: candidate.areaM2 > 0 && candidate.bedrooms >= 0 && candidate.bathrooms >= 0,
      detail: "Area, bedrooms and bathrooms are the facts buyers filter on.",
    },
    {
      key: "pricing",
      label: "Pricing for the deal type",
      ok: pricing.ok,
      detail: pricing.detail,
    },
    {
      key: "media",
      label: "At least one photo",
      ok: candidate.photoCount > 0,
      detail:
        candidate.photoCount > 0
          ? `${candidate.photoCount} ${candidate.photoCount === 1 ? "photo" : "photos"} uploaded.`
          : "Upload at least one photo on the Media step.",
    },
  ];
};
