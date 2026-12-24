import type { Db } from "@datum/db";
import { createDevSmsProvider } from "./adapters/dev-sms-provider";
import type { AccountRepository } from "./ports/account-repository";
import type { AgencyRepository } from "./ports/agency-repository";
import type { ClientAccountRepository } from "./ports/client-account-repository";
import type { CountryRepository } from "./ports/country-repository";
import type { FileStorage } from "./ports/file-storage";
import type { InquiryRepository } from "./ports/inquiry-repository";
import type { PlatformRepository } from "./ports/platform-repository";
import type { PropertyRepository } from "./ports/property-repository";
import type { SmsProvider } from "./ports/sms-provider";
import type { WorkspaceRepository } from "./ports/workspace-repository";
import { createPrismaAccountRepository } from "./repositories/prisma-account-repository";
import { createPrismaAgencyRepository } from "./repositories/prisma-agency-repository";
import { createPrismaClientAccountRepository } from "./repositories/prisma-client-account-repository";
import { createPrismaCountryRepository } from "./repositories/prisma-country-repository";
import { createPrismaInquiryRepository } from "./repositories/prisma-inquiry-repository";
import { createPrismaPlatformRepository } from "./repositories/prisma-platform-repository";
import { createPrismaPropertyRepository } from "./repositories/prisma-property-repository";
import { createPrismaWorkspaceRepository } from "./repositories/prisma-workspace-repository";
import { createAccountService } from "./services/account-service";
import type { AccountService } from "./services/account-service";
import { createAgencyService } from "./services/agency-service";
import type { AgencyService } from "./services/agency-service";
import { createClientAccountService } from "./services/client-account-service";
import type { ClientAccountService } from "./services/client-account-service";
import { createCountryService } from "./services/country-service";
import type { CountryService } from "./services/country-service";
import { createInquiryService } from "./services/inquiry-service";
import type { InquiryService } from "./services/inquiry-service";
import { createPlatformService } from "./services/platform-service";
import type { PlatformService } from "./services/platform-service";
import { createPropertyService } from "./services/property-service";
import type { PropertyService } from "./services/property-service";
import { createWorkspaceService } from "./services/workspace-service";
import type { WorkspaceService } from "./services/workspace-service";

export type CoreOptions = {
  storage?: FileStorage;
  sms?: SmsProvider;
  otpSecret?: string;
};

export type Core = {
  countryRepository: CountryRepository;
  propertyRepository: PropertyRepository;
  agencyRepository: AgencyRepository;
  inquiryRepository: InquiryRepository;
  accountRepository: AccountRepository;
  workspaceRepository: WorkspaceRepository;
  platformRepository: PlatformRepository;
  clientAccountRepository: ClientAccountRepository;
  country: CountryService;
  property: PropertyService;
  agency: AgencyService;
  inquiry: InquiryService;
  account: AccountService;
  workspace: WorkspaceService;
  platform: PlatformService;
  clientAccount: ClientAccountService;
};

// One factory so apps and tests assemble the same object graph. Phase 9 swaps the
// repository factories here for HTTP adapters; services do not change.
export const createCore = (db: Db, options: CoreOptions = {}): Core => {
  const countryRepository = createPrismaCountryRepository(db);
  const propertyRepository = createPrismaPropertyRepository(db);
  const agencyRepository = createPrismaAgencyRepository(db);
  const inquiryRepository = createPrismaInquiryRepository(db);
  const accountRepository = createPrismaAccountRepository(db);
  const workspaceRepository = createPrismaWorkspaceRepository(db);
  const platformRepository = createPrismaPlatformRepository(db);
  const clientAccountRepository = createPrismaClientAccountRepository(db);
  return {
    countryRepository,
    propertyRepository,
    agencyRepository,
    inquiryRepository,
    accountRepository,
    workspaceRepository,
    platformRepository,
    clientAccountRepository,
    country: createCountryService(countryRepository),
    property: createPropertyService(propertyRepository),
    agency: createAgencyService(agencyRepository),
    inquiry: createInquiryService(inquiryRepository),
    account: createAccountService(accountRepository),
    workspace: createWorkspaceService(workspaceRepository, options.storage),
    platform: createPlatformService(platformRepository),
    clientAccount: createClientAccountService(clientAccountRepository, {
      sms: options.sms ?? createDevSmsProvider({ logger: () => undefined }),
      secret: options.otpSecret ?? "datum-local-otp-secret",
    }),
  };
};
