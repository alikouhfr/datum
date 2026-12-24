import { Prisma } from "@datum/db";
import type { Db } from "@datum/db";
import type {
  DealType,
  InventoryFilters,
  ListingBasicsInput,
  ListingLocationInput,
  ListingPricingInput,
  ListingSpecsInput,
  ModelFallbackRule,
  ModelLabelsInput,
  ModelSettingsInput,
} from "@datum/contracts";
import type {
  AttentionItem,
  EditorMedia,
  InventoryCounts,
  InventoryRow,
  ListingEditorRecord,
  MediaCreateInput,
  OverviewData,
  WorkspaceIdentity,
  WorkspaceRepository,
} from "../ports/workspace-repository";
import type { CreateListingInput } from "../ports/workspace-repository";

const toNumber = (value: Prisma.Decimal | number): number => Number(value.toString());

const positive = (amount: bigint | null): boolean => amount != null && amount > 0n;

const pricingComplete = (row: { dealType: DealType; priceAmount: bigint | null; depositAmount: bigint | null; exchangeNote: string | null }): boolean => {
  if (row.dealType === "RENT") return positive(row.depositAmount);
  if (row.dealType === "EXCHANGE") return (row.exchangeNote ?? "").trim().length >= 3;
  return positive(row.priceAmount);
};

const editorInclude = {
  district: true,
  agent: { select: { name: true } },
  media: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  model: {
    include: {
      uploadedBy: { select: { name: true } },
      levels: { orderBy: { levelIndex: "asc" } },
      revisions: { orderBy: { revision: "desc" } },
    },
  },
} satisfies Prisma.PropertyInclude;

type EditorRow = Prisma.PropertyGetPayload<{ include: typeof editorInclude }>;

const mapMedia = (media: EditorRow["media"][number]): EditorMedia => ({
  id: media.id,
  kind: media.kind,
  storageKey: media.storageKey,
  alt: media.alt,
  mimeType: media.mimeType,
  sizeBytes: media.sizeBytes,
  sortOrder: media.sortOrder,
  createdAt: media.createdAt,
});

const mapEditor = (row: EditorRow): ListingEditorRecord => ({
  id: row.id,
  ref: row.ref,
  status: row.status,
  dealType: row.dealType,
  streetAddress: row.streetAddress,
  neighborhood: row.neighborhood,
  unitLabel: row.unitLabel,
  postalCode: row.postalCode,
  districtId: row.districtId,
  districtName: row.district.name,
  districtNumber: row.district.number,
  latitude: row.latitude,
  longitude: row.longitude,
  pinAccuracy: row.pinAccuracy,
  metroName: row.metroName,
  metroWalkMin: row.metroWalkMin,
  metroDistanceM: row.metroDistanceM,
  areaM2: toNumber(row.areaM2),
  bedrooms: row.bedrooms,
  bathrooms: row.bathrooms,
  floor: row.floor,
  floorsTotal: row.floorsTotal,
  builtYear: row.builtYear,
  parking: row.parking,
  storage: row.storage,
  facing: row.facing,
  currency: row.currency,
  priceAmount: row.priceAmount,
  depositAmount: row.depositAmount,
  rentAmount: row.rentAmount,
  pricePerM2Amount: row.pricePerM2Amount,
  serviceChargeAmount: row.serviceChargeAmount,
  exchangeNote: row.exchangeNote,
  agentName: row.agent?.name ?? null,
  modelStatus: row.model?.status ?? null,
  modelFileName: row.model?.fileName ?? null,
  modelDetail: row.model
    ? {
        id: row.model.id,
        status: row.model.status,
        fileName: row.model.fileName,
        format: row.model.format,
        revision: row.model.revision,
        fileSizeBytes: row.model.fileSizeBytes,
        triangles: row.model.triangles,
        textureAtlases: row.model.textureAtlases,
        textureMaxEdge: row.model.textureMaxEdge,
        levelsCount: row.model.levelsCount,
        failureReason: row.model.failureReason,
        storageKey: row.model.storageKey,
        sourceKey: row.model.sourceKey,
        posterKey: row.model.posterKey,
        captureKeys: Array.isArray(row.model.captureKeys)
          ? row.model.captureKeys.filter((key): key is string => typeof key === "string")
          : [],
        fallbackPlanKey: row.model.fallbackPlanKey,
        fallbackRule: row.model.fallbackRule as ModelFallbackRule,
        defaultView: row.model.defaultView,
        authorName: row.model.authorName,
        uploadedByName: row.model.uploadedBy?.name ?? null,
        processedAt: row.model.processedAt,
        levels: row.model.levels.map((level) => ({
          id: level.id,
          levelIndex: level.levelIndex,
          nodeName: level.nodeName,
          storeyLabel: level.storeyLabel,
          unitsCount: level.unitsCount,
          areaM2: level.areaM2 != null ? toNumber(level.areaM2) : null,
        })),
        revisions: row.model.revisions.map((entry) => ({
          id: entry.id,
          revision: entry.revision,
          fileName: entry.fileName,
          status: entry.status,
          fileSizeBytes: entry.fileSizeBytes,
          triangles: entry.triangles,
          levelsCount: entry.levelsCount,
          failureReason: entry.failureReason,
          processedAt: entry.processedAt,
          archivedAt: entry.archivedAt,
        })),
      }
    : null,
  publishedAt: row.publishedAt,
  updatedAt: row.updatedAt,
  version: row.version,
  media: row.media.map(mapMedia),
});

const statsWindow = async (db: Db, agencyId: string): Promise<{ from: Date; through: Date } | null> => {
  const latest = await db.listingDailyStat.aggregate({
    where: { property: { agencyId, deletedAt: null } },
    _max: { day: true },
  });
  const through = latest._max.day;
  if (!through) return null;
  const from = new Date(through);
  from.setUTCDate(from.getUTCDate() - 6);
  return { from, through };
};

const refPrefixFor = (countryCode: string): string =>
  countryCode.toLowerCase() === "ir" ? "D" : countryCode.charAt(0).toUpperCase();

export const createPrismaWorkspaceRepository = (db: Db): WorkspaceRepository => ({
  identity: async (agencyId) => {
    const agency = await db.agency.findUnique({
      where: { id: agencyId },
      include: { city: { include: { country: true } } },
    });
    if (!agency?.city?.country) return null;
    const country = agency.city.country;
    const agentCount = await db.user.count({
      where: { agencyId, deletedAt: null, role: { in: ["AGENCY_ADMIN", "AGENT"] } },
    });
    const identity: WorkspaceIdentity = {
      agencyId: agency.id,
      agencyName: agency.name,
      cityName: agency.city.name,
      countryId: country.id,
      countryCode: country.code,
      countryName: country.name,
      currency: country.currency,
      currencyLabel: country.currencyLabel,
      currencyMinorUnits: country.currencyMinorUnits,
      enabledDealTypes: country.enabledDealTypes,
      agentCount,
    };
    return identity;
  },

  navCounts: async (agencyId) => {
    const [inventory, modelQueue, openInquiries] = await Promise.all([
      db.property.count({ where: { agencyId, deletedAt: null } }),
      db.propertyModel.count({
        where: { status: { in: ["PROCESSING", "FAILED"] }, property: { agencyId, deletedAt: null } },
      }),
      db.inquiry.count({
        where: { status: { in: ["NEW", "OPENED"] }, property: { agencyId, deletedAt: null } },
      }),
    ]);
    return { inventory, modelQueue, openInquiries };
  },

  overview: async (agencyId) => {
    const properties = await db.property.findMany({
      where: { agencyId, deletedAt: null },
      select: {
        id: true,
        ref: true,
        streetAddress: true,
        status: true,
        dealType: true,
        priceAmount: true,
        depositAmount: true,
        exchangeNote: true,
        latitude: true,
        longitude: true,
        districtId: true,
        _count: { select: { media: true } },
      },
    });

    const models = await db.propertyModel.findMany({
      where: { property: { agencyId, deletedAt: null } },
      select: {
        status: true,
        fileName: true,
        failureReason: true,
        updatedAt: true,
        property: { select: { ref: true, streetAddress: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const window = await statsWindow(db, agencyId);
    let views7d = 0;
    if (window) {
      const sum = await db.listingDailyStat.aggregate({
        where: { property: { agencyId, deletedAt: null }, day: { gte: window.from, lte: window.through } },
        _sum: { views: true },
      });
      views7d = sum._sum.views ?? 0;
    }

    const inquiryGroups = await db.inquiry.groupBy({
      by: ["status"],
      where: { property: { agencyId, deletedAt: null } },
      _count: { _all: true },
    });
    const inquiryCount = (statuses: string[]): number =>
      inquiryGroups.filter((group) => statuses.includes(group.status)).reduce((sum, group) => sum + group._count._all, 0);

    const districtIds = [...new Set(properties.map((property) => property.districtId))];
    const districts = await db.district.findMany({
      where: { id: { in: districtIds } },
      select: { id: true, name: true, number: true },
    });
    const districtById = new Map(districts.map((district) => [district.id, district]));
    const districtCounts = new Map<string, { districtName: string; districtNumber: number | null; count: number }>();
    for (const property of properties) {
      const district = districtById.get(property.districtId);
      const key = property.districtId;
      const existing = districtCounts.get(key);
      if (existing) existing.count += 1;
      else {
        districtCounts.set(key, {
          districtName: district?.name ?? "Unassigned",
          districtNumber: district?.number ?? null,
          count: 1,
        });
      }
    }
    const byDistrict = [...districtCounts.values()].sort((a, b) => b.count - a.count || a.districtName.localeCompare(b.districtName));

    const publishedRefs = new Set(properties.filter((property) => property.status === "PUBLISHED").map((property) => property.ref));
    const failedRefs = new Set(models.filter((model) => model.status === "FAILED").map((model) => model.property.ref));
    const publishedFirst: AttentionItem[] = [];
    const drafts: AttentionItem[] = [];
    for (const property of properties) {
      const blockers: string[] = [];
      if (property.latitude == null || property.longitude == null) blockers.push("Entrance pin missing");
      if (property._count.media === 0) blockers.push("No photos uploaded");
      if (!pricingComplete(property)) blockers.push("Pricing incomplete for the deal type");
      if (failedRefs.has(property.ref)) blockers.push("Model failed validation");
      if (blockers.length === 0) {
        if (property.status === "DRAFT") {
          drafts.push({ ref: property.ref, streetAddress: property.streetAddress, status: property.status, reason: "Draft ready to publish" });
        }
        continue;
      }
      const item: AttentionItem = {
        ref: property.ref,
        streetAddress: property.streetAddress,
        status: property.status,
        reason: blockers.join(" · "),
      };
      if (property.status === "DRAFT") drafts.push(item);
      else publishedFirst.push(item);
    }
    const needsAttention = [...publishedFirst, ...drafts].slice(0, 6);

    const modelQueue = models
      .filter((model) => model.status === "PROCESSING" || model.status === "FAILED" || model.status === "MISSING")
      .map((model) => ({
        ref: model.property.ref,
        streetAddress: model.property.streetAddress,
        status: model.status,
        fileName: model.fileName,
        failureReason: model.failureReason,
        updatedAt: model.updatedAt,
      }));

    const figures: OverviewData["figures"] = {
      liveListings: properties.filter((property) => property.status === "PUBLISHED").length,
      totalListings: properties.length,
      draftListings: properties.filter((property) => property.status === "DRAFT").length,
      views7d,
      statsThrough: window?.through ?? null,
      modelReady: models.filter((model) => model.status === "READY").length,
      modelReadyLive: models.filter((model) => model.status === "READY" && publishedRefs.has(model.property.ref)).length,
      modelProcessing: models.filter((model) => model.status === "PROCESSING").length,
      modelFailed: models.filter((model) => model.status === "FAILED").length,
      openInquiries: inquiryCount(["NEW", "OPENED"]),
      newInquiries: inquiryCount(["NEW"]),
    };

    return { figures, byDistrict, needsAttention, modelQueue };
  },

  inventory: async (agencyId: string, filters: InventoryFilters) => {
    const and: Prisma.PropertyWhereInput[] = [{ agencyId, deletedAt: null }];
    if (filters.status) and.push({ status: filters.status });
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
        ],
      });
    }
    const [rows, grouped] = await Promise.all([
      db.property.findMany({
        where: { AND: and },
        orderBy: [{ updatedAt: "desc" }, { ref: "desc" }],
        include: {
          district: { select: { name: true, number: true } },
          model: { select: { status: true, fileName: true } },
        },
      }),
      db.property.groupBy({
        by: ["status"],
        where: { agencyId, deletedAt: null },
        _count: { _all: true },
      }),
    ]);

    const window = await statsWindow(db, agencyId);
    const viewByProperty = new Map<string, number>();
    if (window && rows.length > 0) {
      const groupedViews = await db.listingDailyStat.groupBy({
        by: ["propertyId"],
        where: { propertyId: { in: rows.map((row) => row.id) }, day: { gte: window.from, lte: window.through } },
        _sum: { views: true },
      });
      for (const entry of groupedViews) viewByProperty.set(entry.propertyId, entry._sum.views ?? 0);
    }

    const counts: InventoryCounts = { all: 0, draft: 0, published: 0, archived: 0 };
    for (const group of grouped) {
      counts.all += group._count._all;
      if (group.status === "DRAFT") counts.draft = group._count._all;
      if (group.status === "PUBLISHED") counts.published = group._count._all;
      if (group.status === "ARCHIVED") counts.archived = group._count._all;
    }

    const mapped: InventoryRow[] = rows.map((row) => ({
      ref: row.ref,
      streetAddress: row.streetAddress,
      neighborhood: row.neighborhood,
      districtName: row.district.name,
      districtNumber: row.district.number,
      status: row.status,
      dealType: row.dealType,
      areaM2: toNumber(row.areaM2),
      currency: row.currency,
      priceAmount: row.priceAmount,
      depositAmount: row.depositAmount,
      rentAmount: row.rentAmount,
      exchangeNote: row.exchangeNote,
      modelStatus: row.model?.status ?? null,
      modelFileName: row.model?.fileName ?? null,
      views7d: viewByProperty.get(row.id) ?? 0,
      updatedAt: row.updatedAt,
      publishedAt: row.publishedAt,
    }));

    return { rows: mapped, counts };
  },

  districts: async (countryId) =>
    db.district.findMany({
      where: { city: { countryId } },
      orderBy: [{ number: "asc" }, { name: "asc" }],
      select: { id: true, slug: true, name: true, number: true },
    }),

  findEditor: async (agencyId, ref) => {
    const row = await db.property.findFirst({
      where: { agencyId, ref, deletedAt: null },
      include: editorInclude,
    });
    return row ? mapEditor(row) : null;
  },

  createDraft: async (agencyId, input: CreateListingInput) => {
    const agency = await db.agency.findUnique({
      where: { id: agencyId },
      include: { city: { include: { country: true } } },
    });
    const country = agency?.city?.country;
    if (!country) throw new Error("The agency has no market configured.");
    const district = await db.district.findFirst({
      where: { id: input.districtId, city: { countryId: country.id } },
      select: { id: true },
    });
    if (!district) throw new Error("That district is not in this market.");

    const prefix = refPrefixFor(country.code);
    const existing = await db.property.findMany({
      where: { ref: { startsWith: `${prefix}-` } },
      select: { ref: true },
    });
    let max = 1000;
    for (const row of existing) {
      const numeric = Number.parseInt(row.ref.slice(prefix.length + 1), 10);
      if (Number.isFinite(numeric) && numeric > max) max = numeric;
    }
    const ref = `${prefix}-${String(max + 1).padStart(4, "0")}`;

    await db.property.create({
      data: {
        ref,
        agencyId,
        agentId: input.agentId,
        countryId: country.id,
        districtId: district.id,
        status: "DRAFT",
        dealType: input.dealType,
        streetAddress: input.streetAddress,
        neighborhood: input.neighborhood ?? null,
        unitLabel: input.unitLabel ?? null,
        postalCode: input.postalCode ?? null,
        areaM2: input.areaM2,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        parking: 0,
        storage: 0,
        pinAccuracy: "EXACT",
        currency: country.currency,
      },
    });
    return { ref };
  },

  updateBasics: async (agencyId, ref, input: ListingBasicsInput) => {
    const result = await db.property.updateMany({
      where: { agencyId, ref, deletedAt: null },
      data: {
        streetAddress: input.streetAddress,
        neighborhood: input.neighborhood ?? null,
        unitLabel: input.unitLabel ?? null,
        postalCode: input.postalCode ?? null,
        dealType: input.dealType,
      },
    });
    return result.count > 0;
  },

  updateLocation: async (agencyId, ref, input: ListingLocationInput) => {
    const result = await db.property.updateMany({
      where: { agencyId, ref, deletedAt: null },
      data: {
        districtId: input.districtId,
        latitude: input.latitude,
        longitude: input.longitude,
        pinAccuracy: input.pinAccuracy,
        metroName: input.metroName ?? null,
        metroWalkMin: input.metroWalkMin ?? null,
        metroDistanceM: input.metroDistanceM ?? null,
      },
    });
    return result.count > 0;
  },

  updateSpecs: async (agencyId, ref, input: ListingSpecsInput) => {
    const result = await db.property.updateMany({
      where: { agencyId, ref, deletedAt: null },
      data: {
        areaM2: input.areaM2,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        floor: input.floor ?? null,
        floorsTotal: input.floorsTotal ?? null,
        builtYear: input.builtYear ?? null,
        parking: input.parking,
        storage: input.storage,
        facing: input.facing ?? null,
      },
    });
    return result.count > 0;
  },

  updatePricing: async (agencyId, ref, input: ListingPricingInput, pricePerM2Amount: bigint | null) => {
    const toAmount = (value: string | null): bigint | null => (value != null ? BigInt(value) : null);
    const result = await db.property.updateMany({
      where: { agencyId, ref, deletedAt: null },
      data: {
        priceAmount: toAmount(input.priceAmount),
        depositAmount: toAmount(input.depositAmount),
        rentAmount: toAmount(input.rentAmount),
        pricePerM2Amount,
        serviceChargeAmount: toAmount(input.serviceChargeAmount),
        exchangeNote: input.exchangeNote,
      },
    });
    return result.count > 0;
  },

  addMedia: async (agencyId, ref, media: MediaCreateInput) => {
    const property = await db.property.findFirst({
      where: { agencyId, ref, deletedAt: null },
      select: { id: true },
    });
    if (!property) return null;
    const row = await db.media.create({
      data: {
        propertyId: property.id,
        kind: media.kind,
        storageKey: media.storageKey,
        alt: media.alt,
        mimeType: media.mimeType,
        sizeBytes: media.sizeBytes,
        width: media.width,
        height: media.height,
        sortOrder: 0,
      },
    });
    return mapMedia(row);
  },

  removeMedia: async (agencyId, ref, mediaId) => {
    const row = await db.media.findFirst({
      where: { id: mediaId, property: { agencyId, ref, deletedAt: null } },
      select: { id: true, storageKey: true },
    });
    if (!row) return null;
    await db.media.delete({ where: { id: row.id } });
    return row.storageKey;
  },

  setPublished: async (agencyId, ref, publishedAt) => {
    const result = await db.property.updateMany({
      where: { agencyId, ref, deletedAt: null },
      data: { status: "PUBLISHED", publishedAt, version: { increment: 1 } },
    });
    return result.count > 0;
  },

  saveModelLabels: async (agencyId, ref, labels: ModelLabelsInput["labels"]) => {
    const property = await db.property.findFirst({
      where: { agencyId, ref, deletedAt: null },
      select: { model: { select: { id: true } } },
    });
    if (!property?.model) return false;
    const modelId = property.model.id;
    await db.$transaction(
      labels.map((label) =>
        db.modelLevel.updateMany({
          where: { modelId, levelIndex: label.levelIndex },
          data: { storeyLabel: label.storeyLabel },
        }),
      ),
    );
    return true;
  },

  saveModelSettings: async (agencyId, ref, input: ModelSettingsInput) => {
    const property = await db.property.findFirst({
      where: { agencyId, ref, deletedAt: null },
      select: { model: { select: { id: true, defaultView: true } } },
    });
    if (!property) return { ok: false, notFound: true };
    if (!property.model) return { ok: false, noModel: true };
    const currentView =
      property.model.defaultView && typeof property.model.defaultView === "object" && !Array.isArray(property.model.defaultView)
        ? (property.model.defaultView as Record<string, unknown>)
        : {};
    const result = await db.propertyModel.updateMany({
      where: { id: property.model.id },
      data: {
        defaultView: { ...currentView, preset: input.defaultPreset },
        fallbackRule: input.fallbackRule,
        version: { increment: 1 },
      },
    });
    return { ok: result.count > 0 };
  },

  removeModel: async (agencyId, ref) => {
    const property = await db.property.findFirst({
      where: { agencyId, ref, deletedAt: null },
      select: {
        id: true,
        model: {
          select: {
            id: true,
            storageKey: true,
            sourceKey: true,
            posterKey: true,
            captureKeys: true,
            fallbackPlanKey: true,
            revisions: {
              select: { storageKey: true, sourceKey: true, posterKey: true, captureKeys: true },
            },
          },
        },
      },
    });
    if (!property?.model) return { removed: false, keys: [] };
    const keys = new Set<string>();
    const add = (key: string | null): void => {
      if (key) keys.add(key);
    };
    const addCaptures = (captures: Prisma.JsonValue): void => {
      if (Array.isArray(captures)) {
        for (const entry of captures) if (typeof entry === "string") keys.add(entry);
      }
    };
    add(property.model.storageKey);
    add(property.model.sourceKey);
    add(property.model.posterKey);
    add(property.model.fallbackPlanKey);
    addCaptures(property.model.captureKeys);
    for (const revision of property.model.revisions) {
      add(revision.storageKey);
      add(revision.sourceKey);
      add(revision.posterKey);
      addCaptures(revision.captureKeys);
    }
    await db.$transaction([
      db.modelRevision.deleteMany({ where: { propertyId: property.id } }),
      db.propertyModel.delete({ where: { id: property.model.id } }),
    ]);
    return { removed: true, keys: [...keys] };
  },
});
