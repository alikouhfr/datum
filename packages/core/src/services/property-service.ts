import type { PropertyFilters } from "@datum/contracts";
import type { PropertyCard, PropertyRepository } from "../ports/property-repository";
import { sortPropertyCards } from "./propertySort";

export type PropertySearchResult = {
  listings: PropertyCard[];
  filters: PropertyFilters;
};

export type PropertyService = {
  counts: PropertyRepository["countByCountry"];
  listPublished: PropertyRepository["listPublished"];
  search: (countryId: string, filters: PropertyFilters) => Promise<PropertySearchResult>;
  getByRef: (countryId: string, ref: string) => Promise<PropertyCard | null>;
  districts: PropertyRepository["listDistricts"];
  getModelStage: PropertyRepository["getModelStage"];
};

export const createPropertyService = (repository: PropertyRepository): PropertyService => ({
  counts: repository.countByCountry,

  listPublished: repository.listPublished,

  search: async (countryId, filters) => {
    const rows = await repository.searchPublished(countryId, filters);
    return {
      listings: sortPropertyCards(rows, filters.sort ?? "newest"),
      filters,
    };
  },

  getByRef: (countryId, ref) => repository.findPublishedByRef(countryId, ref.toUpperCase()),

  districts: repository.listDistricts,

  getModelStage: (countryId, ref) => repository.getModelStage(countryId, ref.toUpperCase()),
});
