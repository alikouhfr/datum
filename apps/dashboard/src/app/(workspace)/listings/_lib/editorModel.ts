import type { ListingEditorRecord } from "@datum/core";
import type { StepItem } from "@datum/ui";
import { minorToMajorText } from "@datum/contracts";

export type EditorStepKey = "basics" | "location" | "specs" | "pricing" | "media" | "model" | "publish";

export const FACING_OPTIONS: string[] = ["", "North", "South", "East", "West"];

export const EDITOR_STEPS: Array<{ key: EditorStepKey; label: string }> = [
  { key: "basics", label: "Basics" },
  { key: "location", label: "Location" },
  { key: "specs", label: "Specs" },
  { key: "pricing", label: "Pricing" },
  { key: "media", label: "Media" },
  { key: "model", label: "3D model" },
  { key: "publish", label: "Publish" },
];

export const isStepKey = (value: string | undefined): value is EditorStepKey =>
  EDITOR_STEPS.some((step) => step.key === value);

const pricingReady = (record: ListingEditorRecord): boolean => {
  if (record.dealType === "RENT") return record.depositAmount != null && record.depositAmount > 0n;
  if (record.dealType === "EXCHANGE") return (record.exchangeNote ?? "").trim().length >= 3;
  return record.priceAmount != null && record.priceAmount > 0n;
};

export const stepDone = (record: ListingEditorRecord, key: EditorStepKey): boolean => {
  if (key === "basics") return record.streetAddress.trim().length >= 3;
  if (key === "location") return record.latitude != null && record.longitude != null;
  if (key === "specs") return record.areaM2 > 0 && record.bedrooms >= 0 && record.bathrooms >= 0;
  if (key === "pricing") return pricingReady(record);
  if (key === "media") return record.media.some((media) => media.kind === "PHOTO");
  if (key === "model") return record.modelStatus === "READY";
  return record.status === "PUBLISHED";
};

export const editorStepItems = (record: ListingEditorRecord, active: EditorStepKey): StepItem[] =>
  EDITOR_STEPS.map((step) => {
    const photoCount = record.media.filter((media) => media.kind === "PHOTO").length;
    const mediaMeta = step.key === "media" ? `${photoCount} ${photoCount === 1 ? "photo" : "photos"}` : undefined;
    const modelMeta =
      step.key === "model"
        ? record.modelDetail
          ? `r${record.modelDetail.revision}`
          : "none"
        : undefined;
    return {
      label: step.label,
      href: `/listings/${record.ref}?step=${step.key}`,
      state: step.key === active ? "current" : stepDone(record, step.key) ? "done" : "todo",
      meta: modelMeta ?? mediaMeta,
    };
  });

export type PricingDefaults = {
  priceAmount: string;
  depositAmount: string;
  rentAmount: string;
  serviceChargeAmount: string;
  exchangeNote: string;
};

// Minor-unit columns back to the major-unit text the pricing inputs show.
export const pricingDefaults = (record: ListingEditorRecord, minorUnits: number): PricingDefaults => ({
  priceAmount: record.priceAmount != null ? minorToMajorText(record.priceAmount.toString(), minorUnits) : "",
  depositAmount: record.depositAmount != null ? minorToMajorText(record.depositAmount.toString(), minorUnits) : "",
  rentAmount: record.rentAmount != null ? minorToMajorText(record.rentAmount.toString(), minorUnits) : "",
  serviceChargeAmount:
    record.serviceChargeAmount != null ? minorToMajorText(record.serviceChargeAmount.toString(), minorUnits) : "",
  exchangeNote: record.exchangeNote ?? "",
});
