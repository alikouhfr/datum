import type { Db } from "@datum/db";
import type { AgencyRecord, AgencyRepository } from "../ports/agency-repository";

export const createPrismaAgencyRepository = (db: Db): AgencyRepository => ({
  findBySlug: async (slug) => {
    const row = await db.agency.findUnique({
      where: { slug },
      include: { city: { select: { name: true, countryId: true } } },
    });
    if (!row) return null;
    const record: AgencyRecord = {
      id: row.id,
      name: row.name,
      slug: row.slug,
      status: row.status,
      phone: row.phone,
      cityName: row.city?.name ?? null,
      countryId: row.city?.countryId ?? null,
      verifiedAt: row.verifiedAt,
    };
    return record;
  },
});
