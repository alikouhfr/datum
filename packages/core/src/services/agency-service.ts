import type { AgencyRepository, AgencyRecord } from "../ports/agency-repository";

export type AgencyService = {
  findBySlug: (slug: string) => Promise<AgencyRecord | null>;
};

export const createAgencyService = (repository: AgencyRepository): AgencyService => ({
  findBySlug: (slug) => repository.findBySlug(slug),
});
