import type { AgencyStatus, DealType, Direction, MarketAdminInput } from "@datum/contracts";

export type AgencyAdminRow = {
  id: string;
  name: string;
  slug: string;
  status: AgencyStatus;
  cityName: string | null;
  countryName: string | null;
  usersCount: number;
  listingsCount: number;
  verifiedAt: Date | null;
  createdAt: Date;
};

export type MarketAdminRow = {
  id: string;
  code: string;
  name: string;
  currency: string;
  currencyLabel: string;
  currencyMinorUnits: number;
  defaultLocale: string;
  direction: Direction;
  enabledDealTypes: DealType[];
  mapProvider: string | null;
  isActive: boolean;
  position: number;
  listingsCount: number;
};

export type PlatformRepository = {
  listAgencies: () => Promise<AgencyAdminRow[]>;
  setAgencyStatus: (agencyId: string, status: AgencyStatus) => Promise<boolean>;
  listMarkets: () => Promise<MarketAdminRow[]>;
  updateMarket: (marketId: string, input: MarketAdminInput) => Promise<boolean>;
};
