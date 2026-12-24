import { randomUUID } from "node:crypto";
import type {
  InventoryFilters,
  ListingBasicsInput,
  ListingLocationInput,
  ListingPricingInput,
  ListingSpecsInput,
  ModelLabelsInput,
  ModelSettingsInput,
} from "@datum/contracts";
import type { FileStorage } from "../ports/file-storage";
import type {
  EditorMedia,
  InventoryResult,
  ListingEditorRecord,
  OverviewData,
  WorkspaceIdentity,
  WorkspaceNavCounts,
  WorkspaceRepository,
} from "../ports/workspace-repository";
import { evaluatePublishReadiness } from "./publishChecks";
import type { PublishCheck } from "./publishChecks";

export const MEDIA_MAX_BYTES = 6_000_000;

const MEDIA_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const zero = (amount: string | null): boolean => amount == null || /^0+$/.test(amount);

export type PublishResult = {
  ok: boolean;
  notFound?: boolean;
  checks: PublishCheck[];
};

export type MediaUpload = {
  kind: "PHOTO" | "FLOOR_PLAN";
  fileName: string;
  mimeType: string;
  alt: string | null;
  data: Uint8Array;
};

export type MediaUploadResult =
  | { ok: true; media: EditorMedia }
  | { ok: false; message: string };

export type CreateDraftInput = ListingBasicsInput & {
  districtId: string;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
};

export type WorkspaceService = {
  identity: (agencyId: string) => Promise<WorkspaceIdentity | null>;
  navCounts: (agencyId: string) => Promise<WorkspaceNavCounts>;
  overview: (agencyId: string) => Promise<OverviewData>;
  inventory: (agencyId: string, filters: InventoryFilters) => Promise<InventoryResult>;
  districts: (countryId: string) => Promise<Awaited<ReturnType<WorkspaceRepository["districts"]>>>;
  editor: (agencyId: string, ref: string) => Promise<ListingEditorRecord | null>;
  createDraft: (agencyId: string, agentId: string, input: CreateDraftInput) => Promise<{ ref: string }>;
  saveBasics: (agencyId: string, ref: string, input: ListingBasicsInput) => Promise<boolean>;
  saveLocation: (agencyId: string, ref: string, input: ListingLocationInput) => Promise<boolean>;
  saveSpecs: (agencyId: string, ref: string, input: ListingSpecsInput) => Promise<boolean>;
  savePricing: (agencyId: string, ref: string, input: ListingPricingInput) => Promise<boolean>;
  publish: (agencyId: string, ref: string) => Promise<PublishResult>;
  addMedia: (agencyId: string, ref: string, upload: MediaUpload) => Promise<MediaUploadResult>;
  removeMedia: (agencyId: string, ref: string, mediaId: string) => Promise<boolean>;
  saveModelLabels: (agencyId: string, ref: string, labels: ModelLabelsInput["labels"]) => Promise<boolean>;
  saveModelSettings: (
    agencyId: string,
    ref: string,
    input: ModelSettingsInput,
  ) => Promise<{ ok: boolean; notFound?: boolean; noModel?: boolean }>;
  removeModel: (agencyId: string, ref: string) => Promise<boolean>;
};

export const createWorkspaceService = (
  repository: WorkspaceRepository,
  storage?: FileStorage,
): WorkspaceService => ({
  identity: (agencyId) => repository.identity(agencyId),
  navCounts: (agencyId) => repository.navCounts(agencyId),
  overview: (agencyId) => repository.overview(agencyId),
  inventory: (agencyId, filters) => repository.inventory(agencyId, filters),
  districts: (countryId) => repository.districts(countryId),

  editor: (agencyId, ref) => repository.findEditor(agencyId, ref.toUpperCase()),

  createDraft: async (agencyId, agentId, input) => {
    const identity = await repository.identity(agencyId);
    if (!identity) throw new Error("The agency has no market configured.");
    return repository.createDraft(agencyId, { ...input, agentId }, identity.currency);
  },

  saveBasics: (agencyId, ref, input) => repository.updateBasics(agencyId, ref.toUpperCase(), input),
  saveLocation: (agencyId, ref, input) => repository.updateLocation(agencyId, ref.toUpperCase(), input),
  saveSpecs: (agencyId, ref, input) => repository.updateSpecs(agencyId, ref.toUpperCase(), input),

  // Deal-type rules decide which amounts survive; price per m² is derived for sales and
  // cleared for every other deal type (a swap or a rent has no per-m² price).
  savePricing: async (agencyId, ref, input) => {
    const upperRef = ref.toUpperCase();
    const record = await repository.findEditor(agencyId, upperRef);
    if (!record) return false;

    // The deal type is saved on the Basics step; pricing always follows the stored value.
    const dealType = record.dealType;
    let priceAmount = input.priceAmount;
    let depositAmount = input.depositAmount;
    let rentAmount: string | null;
    let exchangeNote = input.exchangeNote;
    let pricePerM2Amount: bigint | null = null;

    if (dealType === "SALE" || dealType === "PRE_SALE") {
      depositAmount = null;
      rentAmount = null;
      exchangeNote = null;
      if (input.priceAmount != null && !zero(input.priceAmount) && record.areaM2 > 0) {
        pricePerM2Amount = BigInt(Math.round(Number(input.priceAmount) / record.areaM2));
      }
    } else if (dealType === "RENT") {
      priceAmount = null;
      exchangeNote = null;
      rentAmount = input.rentAmount != null && !zero(input.rentAmount) ? input.rentAmount : null;
    } else {
      depositAmount = null;
      rentAmount = null;
    }

    const serviceChargeAmount = input.serviceChargeAmount != null && !zero(input.serviceChargeAmount)
      ? input.serviceChargeAmount
      : null;

    return repository.updatePricing(
      agencyId,
      upperRef,
      { ...input, priceAmount, depositAmount, rentAmount, serviceChargeAmount, exchangeNote },
      pricePerM2Amount,
    );
  },

  publish: async (agencyId, ref) => {
    const upperRef = ref.toUpperCase();
    const record = await repository.findEditor(agencyId, upperRef);
    if (!record) return { ok: false, notFound: true, checks: [] };
    const photoCount = record.media.filter((media) => media.kind === "PHOTO").length;
    const checks = evaluatePublishReadiness({ ...record, photoCount });
    if (checks.some((check) => !check.ok)) return { ok: false, checks };
    const saved = await repository.setPublished(agencyId, upperRef, new Date());
    return { ok: saved, checks };
  },

  addMedia: async (agencyId, ref, upload) => {
    if (!storage) return { ok: false, message: "File storage is not configured." };
    const extension = MEDIA_EXTENSION[upload.mimeType];
    if (!extension) return { ok: false, message: "Photos must be JPEG, PNG or WebP." };
    if (upload.data.byteLength === 0) return { ok: false, message: "The file is empty." };
    if (upload.data.byteLength > MEDIA_MAX_BYTES) return { ok: false, message: "Each file must be 6 MB or smaller." };
    const upperRef = ref.toUpperCase();
    const key = `media/${upperRef}/${randomUUID()}.${extension}`;
    await storage.put(key, upload.data, upload.mimeType);
    const media = await repository.addMedia(agencyId, upperRef, {
      kind: upload.kind,
      storageKey: key,
      alt: upload.alt && upload.alt.trim().length > 0 ? upload.alt.trim().slice(0, 200) : null,
      mimeType: upload.mimeType,
      sizeBytes: upload.data.byteLength,
      width: null,
      height: null,
    });
    if (!media) {
      await storage.remove(key);
      return { ok: false, message: "Listing not found." };
    }
    return { ok: true, media };
  },

  removeMedia: async (agencyId, ref, mediaId) => {
    const key = await repository.removeMedia(agencyId, ref.toUpperCase(), mediaId);
    if (!key) return false;
    if (storage) await storage.remove(key);
    return true;
  },

  saveModelLabels: (agencyId, ref, labels) => repository.saveModelLabels(agencyId, ref.toUpperCase(), labels),

  saveModelSettings: (agencyId, ref, input) => repository.saveModelSettings(agencyId, ref.toUpperCase(), input),

  removeModel: async (agencyId, ref) => {
    const result = await repository.removeModel(agencyId, ref.toUpperCase());
    if (!result.removed) return false;
    if (storage) {
      for (const key of result.keys) await storage.remove(key);
    }
    return true;
  },
});
