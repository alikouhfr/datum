import type {
  DealType,
  InventoryFilters,
  ListingBasicsInput,
  ListingLocationInput,
  ListingPricingInput,
  ListingSpecsInput,
  ListingStatus,
  ModelFallbackRule,
  ModelLabelsInput,
  ModelSettingsInput,
  ModelStatus,
  PinAccuracy,
} from "@datum/contracts";
import type { DistrictOption } from "./property-repository";

export type WorkspaceIdentity = {
  agencyId: string;
  agencyName: string;
  cityName: string | null;
  countryId: string;
  countryCode: string;
  countryName: string;
  currency: string;
  currencyLabel: string;
  currencyMinorUnits: number;
  enabledDealTypes: DealType[];
  agentCount: number;
};

export type WorkspaceNavCounts = {
  inventory: number;
  modelQueue: number;
  openInquiries: number;
};

export type OverviewFigureData = {
  liveListings: number;
  totalListings: number;
  draftListings: number;
  views7d: number;
  statsThrough: Date | null;
  modelReady: number;
  modelReadyLive: number;
  modelProcessing: number;
  modelFailed: number;
  openInquiries: number;
  newInquiries: number;
};

export type AttentionItem = {
  ref: string;
  streetAddress: string;
  status: ListingStatus;
  reason: string;
};

export type ModelQueueItem = {
  ref: string;
  streetAddress: string;
  status: ModelStatus;
  fileName: string;
  failureReason: string | null;
  updatedAt: Date;
};

export type DistrictCount = {
  districtName: string;
  districtNumber: number | null;
  count: number;
};

export type OverviewData = {
  figures: OverviewFigureData;
  byDistrict: DistrictCount[];
  needsAttention: AttentionItem[];
  modelQueue: ModelQueueItem[];
};

export type InventoryRow = {
  ref: string;
  streetAddress: string;
  neighborhood: string | null;
  districtName: string;
  districtNumber: number | null;
  status: ListingStatus;
  dealType: DealType;
  areaM2: number;
  currency: string;
  priceAmount: bigint | null;
  depositAmount: bigint | null;
  rentAmount: bigint | null;
  exchangeNote: string | null;
  modelStatus: ModelStatus | null;
  modelFileName: string | null;
  views7d: number;
  updatedAt: Date;
  publishedAt: Date | null;
};

export type InventoryCounts = {
  all: number;
  draft: number;
  published: number;
  archived: number;
};

export type InventoryResult = {
  rows: InventoryRow[];
  counts: InventoryCounts;
};

export type EditorMedia = {
  id: string;
  kind: "PHOTO" | "FLOOR_PLAN" | "RENDER" | "POSTER" | "SOURCE_MODEL";
  storageKey: string;
  alt: string | null;
  mimeType: string;
  sizeBytes: number;
  sortOrder: number;
  createdAt: Date;
};

export type EditorModelLevel = {
  id: string;
  levelIndex: number;
  nodeName: string;
  storeyLabel: string;
  unitsCount: number | null;
  areaM2: number | null;
};

export type EditorModelRevision = {
  id: string;
  revision: number;
  fileName: string;
  status: ModelStatus;
  fileSizeBytes: number;
  triangles: number | null;
  levelsCount: number | null;
  failureReason: string | null;
  processedAt: Date | null;
  archivedAt: Date;
};

export type EditorModelDetail = {
  id: string;
  status: ModelStatus;
  fileName: string;
  format: string;
  revision: number;
  fileSizeBytes: number;
  triangles: number | null;
  textureAtlases: number | null;
  textureMaxEdge: number | null;
  levelsCount: number | null;
  failureReason: string | null;
  storageKey: string;
  sourceKey: string | null;
  posterKey: string | null;
  captureKeys: string[];
  fallbackPlanKey: string | null;
  fallbackRule: ModelFallbackRule;
  defaultView: unknown;
  authorName: string | null;
  uploadedByName: string | null;
  processedAt: Date | null;
  levels: EditorModelLevel[];
  revisions: EditorModelRevision[];
};

export type ListingEditorRecord = {
  id: string;
  ref: string;
  status: ListingStatus;
  dealType: DealType;
  streetAddress: string;
  neighborhood: string | null;
  unitLabel: string | null;
  postalCode: string | null;
  districtId: string;
  districtName: string;
  districtNumber: number | null;
  latitude: number | null;
  longitude: number | null;
  pinAccuracy: PinAccuracy;
  metroName: string | null;
  metroWalkMin: number | null;
  metroDistanceM: number | null;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  floor: number | null;
  floorsTotal: number | null;
  builtYear: number | null;
  parking: number;
  storage: number;
  facing: string | null;
  currency: string;
  priceAmount: bigint | null;
  depositAmount: bigint | null;
  rentAmount: bigint | null;
  pricePerM2Amount: bigint | null;
  serviceChargeAmount: bigint | null;
  exchangeNote: string | null;
  agentName: string | null;
  modelStatus: ModelStatus | null;
  modelFileName: string | null;
  modelDetail: EditorModelDetail | null;
  publishedAt: Date | null;
  updatedAt: Date;
  version: number;
  media: EditorMedia[];
};

export type CreateListingInput = ListingBasicsInput & {
  districtId: string;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  agentId: string;
};

export type MediaCreateInput = {
  kind: "PHOTO" | "FLOOR_PLAN";
  storageKey: string;
  alt: string | null;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
};

export type WorkspaceRepository = {
  identity: (agencyId: string) => Promise<WorkspaceIdentity | null>;
  navCounts: (agencyId: string) => Promise<WorkspaceNavCounts>;
  overview: (agencyId: string) => Promise<OverviewData>;
  inventory: (agencyId: string, filters: InventoryFilters) => Promise<InventoryResult>;
  districts: (countryId: string) => Promise<DistrictOption[]>;
  findEditor: (agencyId: string, ref: string) => Promise<ListingEditorRecord | null>;
  createDraft: (agencyId: string, input: CreateListingInput, countryCurrency: string) => Promise<{ ref: string }>;
  updateBasics: (agencyId: string, ref: string, input: ListingBasicsInput) => Promise<boolean>;
  updateLocation: (agencyId: string, ref: string, input: ListingLocationInput) => Promise<boolean>;
  updateSpecs: (agencyId: string, ref: string, input: ListingSpecsInput) => Promise<boolean>;
  updatePricing: (
    agencyId: string,
    ref: string,
    input: ListingPricingInput,
    pricePerM2Amount: bigint | null,
  ) => Promise<boolean>;
  addMedia: (agencyId: string, ref: string, media: MediaCreateInput) => Promise<EditorMedia | null>;
  removeMedia: (agencyId: string, ref: string, mediaId: string) => Promise<string | null>;
  setPublished: (agencyId: string, ref: string, publishedAt: Date) => Promise<boolean>;
  saveModelLabels: (agencyId: string, ref: string, labels: ModelLabelsInput["labels"]) => Promise<boolean>;
  saveModelSettings: (
    agencyId: string,
    ref: string,
    input: ModelSettingsInput,
  ) => Promise<{ ok: boolean; notFound?: boolean; noModel?: boolean }>;
  removeModel: (agencyId: string, ref: string) => Promise<{ removed: boolean; keys: string[] }>;
};
