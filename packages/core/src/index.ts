export { createCore } from "./core";
export type { Core } from "./core";
export { createPrismaCountryRepository } from "./repositories/prisma-country-repository";
export { createPrismaPropertyRepository } from "./repositories/prisma-property-repository";
export { createCountryService, FALLBACK_MARKET_CODE, resolveMarketCode } from "./services/country-service";
export type { CountryService, MarketResolutionInput } from "./services/country-service";
export { createPropertyService } from "./services/property-service";
export type { PropertyService } from "./services/property-service";
export type { CountryRepository, Market } from "./ports/country-repository";
export type {
  CountryInventoryCounts,
  PropertyCard,
  PropertyRepository,
} from "./ports/property-repository";
