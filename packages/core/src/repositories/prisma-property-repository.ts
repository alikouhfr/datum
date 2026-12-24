import type { Db } from "@datum/db";
import type { PropertyCard, PropertyRepository } from "../ports/property-repository";

export const createPrismaPropertyRepository = (db: Db): PropertyRepository => ({
  listPublished: async (countryId, options) => {
    const rows = await db.property.findMany({
      where: { countryId, status: "PUBLISHED", deletedAt: null },
      orderBy: [{ publishedAt: "desc" }, { ref: "desc" }],
      take: options?.limit,
      include: {
        district: { include: { city: true } },
        model: { select: { status: true } },
        agency: { select: { name: true, slug: true, status: true } },
      },
    });
    return rows.map(toCard);
  },

  countByCountry: async (countryId) => {
    const [total, published] = await Promise.all([
      db.property.count({ where: { countryId, deletedAt: null } }),
      db.property.count({ where: { countryId, status: "PUBLISHED", deletedAt: null } }),
    ]);
    return { total, published };
  },
});

const toCard = (row: {
  id: string;
  ref: string;
  streetAddress: string;
  neighborhood: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  dealType: "SALE" | "RENT" | "PRE_SALE" | "EXCHANGE";
  areaM2: unknown;
  bedrooms: number;
  bathrooms: number;
  floor: number | null;
  floorsTotal: number | null;
  builtYear: number | null;
  priceAmount: bigint | null;
  depositAmount: bigint | null;
  rentAmount: bigint | null;
  pricePerM2Amount: bigint | null;
  exchangeNote: string | null;
  district: { name: string; number: number | null; city: { name: string } };
  model: { status: "MISSING" | "PROCESSING" | "READY" | "FAILED" } | null;
  agency: { name: string; slug: string; status: "PENDING" | "VERIFIED" | "SUSPENDED" };
  publishedAt: Date | null;
  updatedAt: Date;
}): PropertyCard => ({
  id: row.id,
  ref: row.ref,
  streetAddress: row.streetAddress,
  neighborhood: row.neighborhood,
  districtName: row.district.name,
  districtNumber: row.district.number,
  cityName: row.district.city.name,
  status: row.status,
  dealType: row.dealType,
  areaM2: Number(row.areaM2),
  bedrooms: row.bedrooms,
  bathrooms: row.bathrooms,
  floor: row.floor,
  floorsTotal: row.floorsTotal,
  builtYear: row.builtYear,
  priceAmount: row.priceAmount,
  depositAmount: row.depositAmount,
  rentAmount: row.rentAmount,
  pricePerM2Amount: row.pricePerM2Amount,
  exchangeNote: row.exchangeNote,
  modelStatus: row.model?.status ?? null,
  agencyName: row.agency.name,
  agencySlug: row.agency.slug,
  agencyStatus: row.agency.status,
  publishedAt: row.publishedAt,
  updatedAt: row.updatedAt,
});
