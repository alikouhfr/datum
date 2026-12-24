export { createCore } from "./core";
export type { Core } from "./core";
export { createPrismaAgencyRepository } from "./repositories/prisma-agency-repository";
export { createPrismaCountryRepository } from "./repositories/prisma-country-repository";
export { createPrismaInquiryRepository } from "./repositories/prisma-inquiry-repository";
export { createPrismaPropertyRepository } from "./repositories/prisma-property-repository";
export { createAgencyService } from "./services/agency-service";
export type { AgencyService } from "./services/agency-service";
export { createCountryService, FALLBACK_MARKET_CODE, resolveMarketCode } from "./services/country-service";
export type { CountryService, MarketResolutionInput } from "./services/country-service";
export { createInquiryService } from "./services/inquiry-service";
export type { InquiryService, InquirySubmitInput } from "./services/inquiry-service";
export { createPropertyService } from "./services/property-service";
export type { PropertySearchResult, PropertyService } from "./services/property-service";
export { sortPropertyCards } from "./services/propertySort";
export type { AgencyRecord, AgencyRepository } from "./ports/agency-repository";
export type { CountryRepository, Market } from "./ports/country-repository";
export type { InquiryCreateInput, InquiryRepository } from "./ports/inquiry-repository";
export type {
  CountryInventoryCounts,
  DistrictOption,
  PropertyCard,
  PropertyListOptions,
  PropertyRepository,
} from "./ports/property-repository";
