import type { Db } from "@datum/db";
import type { PlatformRepository } from "../ports/platform-repository";

export const createPrismaPlatformRepository = (db: Db): PlatformRepository => ({
  listAgencies: async () => {
    const rows = await db.agency.findMany({
      include: {
        city: { include: { country: true } },
        _count: { select: { users: true, properties: true } },
      },
      orderBy: [{ createdAt: "asc" }],
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      status: row.status,
      cityName: row.city?.name ?? null,
      countryName: row.city?.country?.name ?? null,
      usersCount: row._count.users,
      listingsCount: row._count.properties,
      verifiedAt: row.verifiedAt,
      createdAt: row.createdAt,
    }));
  },

  setAgencyStatus: async (agencyId, status) => {
    const result = await db.agency.updateMany({
      where: { id: agencyId },
      data: {
        status,
        verifiedAt: status === "VERIFIED" ? new Date() : null,
        version: { increment: 1 },
      },
    });
    return result.count > 0;
  },

  listMarkets: async () => {
    const rows = await db.country.findMany({
      orderBy: [{ position: "asc" }, { code: "asc" }],
      include: { _count: { select: { properties: { where: { deletedAt: null } } } } },
    });
    return rows.map((row) => ({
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
      listingsCount: row._count.properties,
    }));
  },

  updateMarket: async (marketId, input) => {
    const result = await db.country.updateMany({
      where: { id: marketId },
      data: {
        currency: input.currency,
        currencyLabel: input.currencyLabel,
        currencyMinorUnits: input.currencyMinorUnits,
        defaultLocale: input.defaultLocale,
        direction: input.direction,
        enabledDealTypes: input.enabledDealTypes,
        mapProvider: input.mapProvider,
        isActive: input.isActive,
        position: input.position,
      },
    });
    return result.count > 0;
  },
});
