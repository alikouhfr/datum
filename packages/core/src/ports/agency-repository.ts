import type { AgencyStatus } from "@datum/contracts";

export type AgencyRecord = {
  id: string;
  name: string;
  slug: string;
  status: AgencyStatus;
  phone: string | null;
  cityName: string | null;
  countryId: string | null;
  verifiedAt: Date | null;
};

export type AgencyRepository = {
  findBySlug: (slug: string) => Promise<AgencyRecord | null>;
};
