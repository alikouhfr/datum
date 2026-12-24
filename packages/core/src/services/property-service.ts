import type { PropertyRepository } from "../ports/property-repository";

export type PropertyService = {
  listPublished: PropertyRepository["listPublished"];
  counts: PropertyRepository["countByCountry"];
};

export const createPropertyService = (repository: PropertyRepository): PropertyService => ({
  listPublished: repository.listPublished,
  counts: repository.countByCountry,
});
