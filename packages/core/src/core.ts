import type { Db } from "@datum/db";
import { createPrismaCountryRepository } from "./repositories/prisma-country-repository";
import { createPrismaPropertyRepository } from "./repositories/prisma-property-repository";
import { createCountryService } from "./services/country-service";
import { createPropertyService } from "./services/property-service";

// One factory so apps and tests assemble the same object graph. Phase 9 swaps the
// repository factories here for HTTP adapters; services do not change.
export const createCore = (db: Db) => {
  const countryRepository = createPrismaCountryRepository(db);
  const propertyRepository = createPrismaPropertyRepository(db);
  return {
    countryRepository,
    propertyRepository,
    country: createCountryService(countryRepository),
    property: createPropertyService(propertyRepository),
  };
};

export type Core = ReturnType<typeof createCore>;
