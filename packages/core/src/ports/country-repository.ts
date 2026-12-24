import type { CountryConfig } from "@datum/contracts";

export type Market = CountryConfig & {
  id: string;
};

export type CountryRepository = {
  listActive: () => Promise<Market[]>;
  findByCode: (code: string) => Promise<Market | null>;
};
