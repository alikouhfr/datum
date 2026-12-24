import type { AgencyStatus, MarketAdminInput } from "@datum/contracts";
import type { AgencyAdminRow, MarketAdminRow, PlatformRepository } from "../ports/platform-repository";

export type PlatformService = {
  agencies: () => Promise<AgencyAdminRow[]>;
  setAgencyStatus: (agencyId: string, status: AgencyStatus) => Promise<boolean>;
  markets: () => Promise<MarketAdminRow[]>;
  updateMarket: (marketId: string, input: MarketAdminInput) => Promise<boolean>;
};

export const createPlatformService = (repository: PlatformRepository): PlatformService => ({
  agencies: () => repository.listAgencies(),
  setAgencyStatus: (agencyId, status) => repository.setAgencyStatus(agencyId, status),
  markets: () => repository.listMarkets(),
  updateMarket: (marketId, input) => repository.updateMarket(marketId, input),
});
