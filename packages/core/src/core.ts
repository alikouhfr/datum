import type { Db } from "@datum/db";
import type { AgencyRepository } from "./ports/agency-repository";
import type { CountryRepository } from "./ports/country-repository";
import type { InquiryRepository } from "./ports/inquiry-repository";
import type { PropertyRepository } from "./ports/property-repository";
import { createPrismaAgencyRepository } from "./repositories/prisma-agency-repository";
import { createPrismaCountryRepository } from "./repositories/prisma-country-repository";
import { createPrismaInquiryRepository } from "./repositories/prisma-inquiry-repository";
import { createPrismaPropertyRepository } from "./repositories/prisma-property-repository";
import { createAgencyService } from "./services/agency-service";
import type { AgencyService } from "./services/agency-service";
import { createCountryService } from "./services/country-service";
import type { CountryService } from "./services/country-service";
import { createInquiryService } from "./services/inquiry-service";
import type { InquiryService } from "./services/inquiry-service";
import { createPropertyService } from "./services/property-service";
import type { PropertyService } from "./services/property-service";

export type Core = {
  countryRepository: CountryRepository;
  propertyRepository: PropertyRepository;
  agencyRepository: AgencyRepository;
  inquiryRepository: InquiryRepository;
  country: CountryService;
  property: PropertyService;
  agency: AgencyService;
  inquiry: InquiryService;
};

// One factory so apps and tests assemble the same object graph. Phase 9 swaps the
// repository factories here for HTTP adapters; services do not change.
export const createCore = (db: Db): Core => {
  const countryRepository = createPrismaCountryRepository(db);
  const propertyRepository = createPrismaPropertyRepository(db);
  const agencyRepository = createPrismaAgencyRepository(db);
  const inquiryRepository = createPrismaInquiryRepository(db);
  return {
    countryRepository,
    propertyRepository,
    agencyRepository,
    inquiryRepository,
    country: createCountryService(countryRepository),
    property: createPropertyService(propertyRepository),
    agency: createAgencyService(agencyRepository),
    inquiry: createInquiryService(inquiryRepository),
  };
};
