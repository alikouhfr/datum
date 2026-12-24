import type { DistrictOption, ListingEditorRecord, PublishCheck } from "@datum/core";

export type BasicsStepProps = {
  record: ListingEditorRecord;
};

export type LocationStepProps = {
  record: ListingEditorRecord;
  districts: DistrictOption[];
};

export type SpecsStepProps = {
  record: ListingEditorRecord;
};

export type PricingStepProps = {
  record: ListingEditorRecord;
  minorUnits: number;
  currencyLabel: string;
};

export type MediaStepProps = {
  record: ListingEditorRecord;
  signedMedia: Record<string, string>;
};

export type PublishStepProps = {
  record: ListingEditorRecord;
  checks: PublishCheck[];
  liveUrl: string | null;
};

export type PublishFormProps = {
  refCode: string;
  ready: boolean;
  fixHref: string | null;
};
