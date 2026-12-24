import { Prisma } from "@datum/db";
import type { Db } from "@datum/db";
import type { DealType, PropertyFilters } from "@datum/contracts";
import type { PropertyCard, PropertyRepository } from "../ports/property-repository";

const cardInclude = {
  district: { include: { city: true } },
  model: {
    select: {
      status: true,
      fileName: true,
      fileSizeBytes: true,
      revision: true,
      triangles: true,
      levelsCount: true,
      failureReason: true,
    },
  },
  agency: { select: { name: true, slug: true, status: true } },
  agent: { select: { name: true } },
} satisfies Prisma.PropertyInclude;

type CardRow = Prisma.PropertyGetPayload<{ include: typeof cardInclude }>;

// Query-param filters to a Prisma where. Price compares the primary amount: priceAmount
// for SALE / PRE_SALE / EXCHANGE, depositAmount for RENT.
const searchWhere = (countryId: string, filters: PropertyFilters, enabledDeals: DealType[]): Prisma.PropertyWhereInput => {
  const and: Prisma.PropertyWhereInput[] = [
    { countryId, status: "PUBLISHED", deletedAt: null },
    { dealType: { in: enabledDeals } },
  ];

  if (filters.deal) and.push({ dealType: filters.deal });
  if (filters.district) and.push({ district: { slug: filters.district } });
  if (filters.q) {
    const q = filters.q;
    and.push({
      OR: [
        { streetAddress: { contains: q, mode: "insensitive" } },
        { neighborhood: { contains: q, mode: "insensitive" } },
        { ref: { contains: q.toUpperCase(), mode: "insensitive" } },
        { district: { name: { contains: q, mode: "insensitive" } } },
        { metroName: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (filters.bedrooms != null) and.push({ bedrooms: { gte: filters.bedrooms } });
  if (filters.minArea != null || filters.maxArea != null) {
    and.push({
      areaM2: { gte: filters.minArea ?? undefined, lte: filters.maxArea ?? undefined },
    });
  }
  if (filters.minPrice != null || filters.maxPrice != null) {
    const range = {
      gte: filters.minPrice != null ? BigInt(filters.minPrice) : undefined,
      lte: filters.maxPrice != null ? BigInt(filters.maxPrice) : undefined,
    };
    and.push({
      OR: [
        { dealType: { in: ["SALE", "PRE_SALE", "EXCHANGE"] }, priceAmount: range },
        { dealType: "RENT", depositAmount: range },
      ],
    });
  }
  if (filters.model) and.push({ model: { is: { status: "READY" } } });

  return { AND: and };
};

export const createPrismaPropertyRepository = (db: Db): PropertyRepository => ({
  countByCountry: async (countryId) => {
    const enabledDeals = await enabledDealTypes(db, countryId);
    const [total, published] = await Promise.all([
      db.property.count({ where: { countryId, deletedAt: null } }),
      db.property.count({ where: { countryId, status: "PUBLISHED", deletedAt: null, dealType: { in: enabledDeals } } }),
    ]);
    return { total, published };
  },

  listPublished: async (countryId, options) => {
    const enabledDeals = await enabledDealTypes(db, countryId);
    const rows = await db.property.findMany({
      where: {
        countryId,
        status: "PUBLISHED",
        deletedAt: null,
        dealType: { in: enabledDeals },
        ...(options?.agencyId ? { agencyId: options.agencyId } : {}),
      },
      orderBy: [{ publishedAt: "desc" }, { ref: "desc" }],
      take: options?.limit,
      include: cardInclude,
    });
    return rows.map(toCard);
  },

  searchPublished: async (countryId, filters) => {
    const enabledDeals = await enabledDealTypes(db, countryId);
    const rows = await db.property.findMany({
      where: searchWhere(countryId, filters, enabledDeals),
      include: cardInclude,
    });
    return rows.map(toCard);
  },

  findPublishedByRef: async (countryId, ref) => {
    const row = await db.property.findFirst({
      where: { countryId, ref, status: "PUBLISHED", deletedAt: null },
      include: cardInclude,
    });
    return row ? toCard(row) : null;
  },

  listDistricts: async (countryId) => {
    const rows = await db.district.findMany({
      where: { city: { countryId } },
      orderBy: [{ number: "asc" }, { name: "asc" }],
      select: { id: true, slug: true, name: true, number: true },
    });
    return rows;
  },

  getModelStage: async (countryId, ref) => {
    const row = await db.property.findFirst({
      where: { countryId, ref, status: "PUBLISHED", deletedAt: null },
      select: {
        id: true,
        ref: true,
        model: { include: { levels: { orderBy: { levelIndex: "asc" } } } },
      },
    });
    if (!row?.model) return null;
    const model = row.model;
    const captureKeys = Array.isArray(model.captureKeys)
      ? model.captureKeys.filter((key): key is string => typeof key === "string")
      : [];
    return {
      propertyId: row.id,
      ref: row.ref,
      status: model.status,
      fileName: model.fileName,
      format: model.format,
      storageKey: model.storageKey,
      sourceKey: model.sourceKey,
      posterKey: model.posterKey,
      captureKeys,
      fallbackPlanKey: model.fallbackPlanKey,
      fileSizeBytes: model.fileSizeBytes,
      triangles: model.triangles,
      textureAtlases: model.textureAtlases,
      textureMaxEdge: model.textureMaxEdge,
      levelsCount: model.levelsCount,
      revision: model.revision,
      authorName: model.authorName,
      failureReason: model.failureReason,
      processedAt: model.processedAt,
      levels: model.levels.map((level) => ({
        levelIndex: level.levelIndex,
        nodeName: level.nodeName,
        storeyLabel: level.storeyLabel,
        unitsCount: level.unitsCount,
        areaM2: level.areaM2 != null ? Number(level.areaM2) : null,
      })),
    };
  },
});

const enabledDealTypes = async (db: Db, countryId: string): Promise<DealType[]> => {
  const country = await db.country.findUnique({ where: { id: countryId }, select: { enabledDealTypes: true } });
  return country?.enabledDealTypes ?? ["SALE", "RENT", "PRE_SALE", "EXCHANGE"];
};

const toCard = (row: CardRow): PropertyCard => ({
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
  parking: row.parking,
  storage: row.storage,
  facing: row.facing,
  latitude: row.latitude,
  longitude: row.longitude,
  pinAccuracy: row.pinAccuracy,
  metroName: row.metroName,
  metroWalkMin: row.metroWalkMin,
  metroDistanceM: row.metroDistanceM,
  metroLat: row.metroLat,
  metroLng: row.metroLng,
  currency: row.currency,
  priceAmount: row.priceAmount,
  depositAmount: row.depositAmount,
  rentAmount: row.rentAmount,
  pricePerM2Amount: row.pricePerM2Amount,
  serviceChargeAmount: row.serviceChargeAmount,
  exchangeNote: row.exchangeNote,
  modelStatus: row.model?.status ?? null,
  modelFileName: row.model?.fileName ?? null,
  modelSizeBytes: row.model?.fileSizeBytes ?? null,
  modelRevision: row.model?.revision ?? null,
  modelTriangles: row.model?.triangles ?? null,
  modelLevelsCount: row.model?.levelsCount ?? null,
  modelFailureReason: row.model?.failureReason ?? null,
  agencyName: row.agency.name,
  agencySlug: row.agency.slug,
  agencyStatus: row.agency.status,
  agentName: row.agent?.name ?? null,
  publishedAt: row.publishedAt,
  updatedAt: row.updatedAt,
});
