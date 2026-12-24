import type {
  AgencyStatus,
  DealType,
  ListingStatus,
  ModelStatus,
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
  priceAmount: bigint | null;
  depositAmount: bigint | null;
  rentAmount: bigint | null;
  pricePerM2Amount: bigint | null;
  exchangeNote: string | null;
  modelStatus: ModelStatus | null;
  agencyName: string;
  agencySlug: string;
  agencyStatus: AgencyStatus;
  publishedAt: Date | null;
  updatedAt: Date;
};

export type CountryInventoryCounts = {
  total: number;
  published: number;
};

export type PropertyRepository = {
  listPublished: (countryId: string, options?: { limit?: number }) => Promise<PropertyCard[]>;
  countByCountry: (countryId: string) => Promise<CountryInventoryCounts>;
};
