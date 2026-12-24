import type {
  DistrictOption,
  EditorModelLevel,
  ListingEditorRecord,
  PublishCheck,
} from "@datum/core";
import type { ModelFallbackRule, ModelViewPreset } from "@datum/contracts";
import type { EditorModelUrls } from "../../_lib/editorData";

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

export type ModelStepProps = {
  record: ListingEditorRecord;
  modelUrls: EditorModelUrls;
};

export type ModelUploadFormProps = {
  refCode: string;
  replace: boolean;
};

export type ModelLabelsFormProps = {
  refCode: string;
  levels: EditorModelLevel[];
};

export type ModelSettingsFormProps = {
  refCode: string;
  defaultPreset: ModelViewPreset;
  fallbackRule: ModelFallbackRule;
};
