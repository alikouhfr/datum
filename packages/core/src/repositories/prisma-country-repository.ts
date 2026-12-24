import type { CountryRepository, Market } from "../ports/country-repository";
import type { Db } from "@datum/db";

export const createPrismaCountryRepository = (db: Db): CountryRepository => ({
  listActive: async () => {
    const rows = await db.country.findMany({
      where: { isActive: true },
      orderBy: { position: "asc" },
    });
    return rows.map(toMarket);
  },

  findByCode: async (code) => {
    const row = await db.country.findUnique({ where: { code: code.toLowerCase() } });
    return row ? toMarket(row) : null;
  },
});

const toMarket = (row: {
  id: string;
  code: string;
  name: string;
  currency: string;
  currencyLabel: string;
  currencyMinorUnits: number;
  defaultLocale: string;
  direction: "LTR" | "RTL";
  enabledDealTypes: ("SALE" | "RENT" | "PRE_SALE" | "EXCHANGE")[];
  mapProvider: string | null;
  isActive: boolean;
  position: number;
}): Market => ({
  id: row.id,
  code: row.code,
  name: row.name,
  currency: row.currency,
  currencyLabel: row.currencyLabel,
  currencyMinorUnits: row.currencyMinorUnits,
  defaultLocale: row.defaultLocale,
  direction: row.direction,
  enabledDealTypes: row.enabledDealTypes,
  mapProvider: row.mapProvider,
  isActive: row.isActive,
  position: row.position,
});
