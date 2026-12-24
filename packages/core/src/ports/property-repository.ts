import type {
  AgencyStatus,
  DealType,
  ListingStatus,
  ModelStatus,
  PinAccuracy,
  PropertyFilters,
} from "@datum/contracts";

// The read model the client app draws. Amounts stay BigInt here; DTOs serialise them
// as decimal strings at the contracts boundary.
export type PropertyCard = {
  id: string;
  ref: string;
  streetAddress: string;
  neighborhood: string | null;
  districtName: string;
  districtNumber: number | null;
  cityName: string;
  status: ListingStatus;
  dealType: DealType;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  floor: number | null;
  floorsTotal: number | null;
  builtYear: number | null;
  parking: number;
  storage: number;
  facing: string | null;
  latitude: number | null;
  longitude: number | null;
  pinAccuracy: PinAccuracy;
  metroName: string | null;
  metroWalkMin: number | null;
  metroDistanceM: number | null;
  metroLat: number | null;
  metroLng: number | null;
  currency: string;
  priceAmount: bigint | null;
  depositAmount: bigint | null;
  rentAmount: bigint | null;
  pricePerM2Amount: bigint | null;
  serviceChargeAmount: bigint | null;
  exchangeNote: string | null;
  modelStatus: ModelStatus | null;
  modelFileName: string | null;
  modelSizeBytes: number | null;
  modelRevision: number | null;
  modelTriangles: number | null;
  modelLevelsCount: number | null;
  modelFailureReason: string | null;
  agencyName: string;
  agencySlug: string;
  agencyStatus: AgencyStatus;
  agentName: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
};

export type CountryInventoryCounts = {
  total: number;
  published: number;
};

export type DistrictOption = {
  id: string;
  slug: string;
  name: string;
  number: number | null;
};

export type PropertyListOptions = {
  limit?: number;
  agencyId?: string;
};

export type ModelStageLevel = {
  levelIndex: number;
  nodeName: string;
  storeyLabel: string;
  unitsCount: number | null;
  areaM2: number | null;
};

export type ModelStageRecord = {
  propertyId: string;
  ref: string;
  status: ModelStatus;
  fileName: string;
  format: string;
  storageKey: string;
  sourceKey: string | null;
  posterKey: string | null;
  captureKeys: string[];
  fallbackPlanKey: string | null;
  fileSizeBytes: number;
  triangles: number | null;
  textureAtlases: number | null;
  textureMaxEdge: number | null;
  levelsCount: number | null;
  revision: number;
  authorName: string | null;
  failureReason: string | null;
  processedAt: Date | null;
  levels: ModelStageLevel[];
};

export type PropertyRepository = {
  countByCountry: (countryId: string) => Promise<CountryInventoryCounts>;
  listPublished: (countryId: string, options?: PropertyListOptions) => Promise<PropertyCard[]>;
  searchPublished: (countryId: string, filters: PropertyFilters) => Promise<PropertyCard[]>;
  findPublishedByRef: (countryId: string, ref: string) => Promise<PropertyCard | null>;
  listDistricts: (countryId: string) => Promise<DistrictOption[]>;
  getModelStage: (countryId: string, ref: string) => Promise<ModelStageRecord | null>;
};
