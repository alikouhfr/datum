import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { config } from "dotenv";
import { createDb } from "./index";

config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const databaseUrl = process.env["DATABASE_URL"];
if (!databaseUrl) throw new Error("DATABASE_URL is missing from the repo-root .env");

const db = createDb(databaseUrl);

// The walk distance from the listing sets where the metro marker sits on the map:
// offset the pin by that many metres on a south-west bearing so the marker lands at
// the right scale without inventing station coordinates the seed does not own.
const offsetFrom = (lat: number, lng: number, meters: number, bearingDeg = 235): { lat: number; lng: number } => {
  const rad = (bearingDeg * Math.PI) / 180;
  const dLat = (meters * Math.cos(rad)) / 111_320;
  const dLng = (meters * Math.sin(rad)) / (111_320 * Math.cos((lat * Math.PI) / 180));
  return { lat: Number((lat + dLat).toFixed(6)), lng: Number((lng + dLng).toFixed(6)) };
};

type Deal = "SALE" | "RENT" | "PRE_SALE" | "EXCHANGE";
type ListingStatusSeed = "PUBLISHED" | "DRAFT";
type ModelSeed =
  | { state: "READY"; file: string; sizeMb: number; levels: number; tris: number; atlases: number; revision: number }
  | { state: "PROCESSING"; file: string; sizeMb: number; levels: number; revision: number }
  | { state: "FAILED"; file: string; sizeMb: number; levels: number; failureReason: string; revision: number };

type Seed = {
  ref: string;
  streetAddress: string;
  neighborhood: string;
  districtNo: number;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  floor: number;
  floorsTotal: number;
  builtYear: number;
  dealType: Deal;
  price?: number;
  ppsqm?: number;
  deposit?: number;
  rent?: number;
  exchangeNote?: string;
  parking: number;
  storage: number;
  facing: string;
  serviceCharge: number;
  status: ListingStatusSeed;
  views: number;
  updated: string;
  latitude: number;
  longitude: number;
  metro: { name: string; min: number; dist: number };
  model?: ModelSeed;
  agent: string;
  agency: "daneshvar" | "sarv";
};

// The twelve listings approved in the prototype, plus D-1050 (exchange) and D-1051
// (rent, full deposit). 14 rows: 12 published, 2 drafts. Three belong to Sarv Estates.
const listings: Seed[] = [
  {
    ref: "D-1042", streetAddress: "No. 12, Sarv-e Gharbi Alley", neighborhood: "Saadat Abad", districtNo: 2,
    areaM2: 185, bedrooms: 3, bathrooms: 2, floor: 3, floorsTotal: 6, builtYear: 2019, dealType: "SALE",
    price: 17_800_000_000, ppsqm: 96_216_216, parking: 2, storage: 1, facing: "South", serviceCharge: 1_200_000,
    status: "PUBLISHED", views: 412, updated: "2025-12-21", latitude: 35.7672, longitude: 51.3735,
    metro: { name: "Sarv", min: 7, dist: 550 }, agent: "mina", agency: "daneshvar",
    model: { state: "READY", file: "sarvgharbi-v3.glb", sizeMb: 4.2, levels: 6, tris: 86_400, atlases: 6, revision: 3 },
  },
  {
    ref: "D-1039", streetAddress: "Unit 4, 8 Golestan-e Dovvom", neighborhood: "Zafaraniyeh", districtNo: 3,
    areaM2: 142, bedrooms: 2, bathrooms: 2, floor: 4, floorsTotal: 5, builtYear: 2015, dealType: "SALE",
    price: 19_600_000_000, ppsqm: 138_028_169, parking: 1, storage: 1, facing: "South-East", serviceCharge: 950_000,
    status: "PUBLISHED", views: 238, updated: "2025-12-19", latitude: 35.7727, longitude: 51.4302,
    metro: { name: "Zafaraniyeh", min: 4, dist: 300 }, agent: "sara", agency: "daneshvar",
    model: { state: "READY", file: "golestan-dovvom-v2.glb", sizeMb: 3.1, levels: 5, tris: 71_200, atlases: 4, revision: 2 },
  },
  {
    ref: "D-1031", streetAddress: "No. 21, Ordibehesht Alley", neighborhood: "Niavaran", districtNo: 1,
    areaM2: 310, bedrooms: 4, bathrooms: 3, floor: 1, floorsTotal: 2, builtYear: 2008, dealType: "SALE",
    price: 52_000_000_000, ppsqm: 167_741_935, parking: 3, storage: 2, facing: "North", serviceCharge: 1_800_000,
    status: "PUBLISHED", views: 296, updated: "2025-12-16", latitude: 35.8088, longitude: 51.4695,
    metro: { name: "Niavaran", min: 9, dist: 700 }, agent: "pouya", agency: "daneshvar",
  },
  {
    ref: "D-1044", streetAddress: "Apt 11, Vanak Park Tower", neighborhood: "Vanak", districtNo: 6,
    areaM2: 118, bedrooms: 2, bathrooms: 2, floor: 11, floorsTotal: 18, builtYear: 2017, dealType: "RENT",
    deposit: 2_500_000_000, rent: 38_000_000, parking: 1, storage: 1, facing: "West", serviceCharge: 1_400_000,
    status: "PUBLISHED", views: 351, updated: "2025-12-22", latitude: 35.7577, longitude: 51.4092,
    metro: { name: "Vanak", min: 3, dist: 220 }, agent: "kaveh", agency: "sarv",
    model: { state: "READY", file: "vanak-park-v4.glb", sizeMb: 2.6, levels: 18, tris: 64_800, atlases: 3, revision: 4 },
  },
  {
    ref: "D-1027", streetAddress: "No. 5, 3rd Gisha Street", neighborhood: "Gisha", districtNo: 2,
    areaM2: 96, bedrooms: 2, bathrooms: 1, floor: 1, floorsTotal: 4, builtYear: 2006, dealType: "RENT",
    deposit: 1_200_000_000, rent: 22_000_000, parking: 1, storage: 1, facing: "East", serviceCharge: 700_000,
    status: "PUBLISHED", views: 187, updated: "2025-12-11", latitude: 35.7492, longitude: 51.3808,
    metro: { name: "Gisha", min: 6, dist: 480 }, agent: "sara", agency: "daneshvar",
    model: { state: "READY", file: "gisha-3-v1.glb", sizeMb: 1.9, levels: 4, tris: 52_100, atlases: 2, revision: 1 },
  },
  {
    ref: "D-1046", streetAddress: "Unit 7, Ekbatan Phase 3, Block B", neighborhood: "Ekbatan", districtNo: 5,
    areaM2: 84, bedrooms: 2, bathrooms: 1, floor: 7, floorsTotal: 11, builtYear: 1978, dealType: "RENT",
    deposit: 900_000_000, rent: 16_000_000, parking: 1, storage: 1, facing: "South-West", serviceCharge: 650_000,
    status: "PUBLISHED", views: 164, updated: "2025-12-22", latitude: 35.7078, longitude: 51.3122,
    metro: { name: "Ekbatan", min: 8, dist: 600 }, agent: "pouya", agency: "daneshvar",
    model: { state: "PROCESSING", file: "ekbatan-b3-v1.glb", sizeMb: 2.9, levels: 11, revision: 1 },
  },
  {
    ref: "D-1035", streetAddress: "No. 30, Jordan Boulevard", neighborhood: "Jordan", districtNo: 3,
    areaM2: 156, bedrooms: 3, bathrooms: 2, floor: 2, floorsTotal: 5, builtYear: 2012, dealType: "SALE",
    price: 23_400_000_000, ppsqm: 150_000_000, parking: 1, storage: 1, facing: "North", serviceCharge: 800_000,
    status: "PUBLISHED", views: 205, updated: "2025-12-18", latitude: 35.7701, longitude: 51.4392,
    metro: { name: "Jordan", min: 5, dist: 380 }, agent: "mina", agency: "daneshvar",
    model: { state: "READY", file: "jordan-30-v2.glb", sizeMb: 5.0, levels: 5, tris: 93_800, atlases: 5, revision: 2 },
  },
  {
    ref: "D-1022", streetAddress: "No. 9, Punak 5th Square", neighborhood: "Punak", districtNo: 5,
    areaM2: 128, bedrooms: 3, bathrooms: 2, floor: 5, floorsTotal: 8, builtYear: 2010, dealType: "SALE",
    price: 9_900_000_000, ppsqm: 77_343_750, parking: 1, storage: 1, facing: "East", serviceCharge: 720_000,
    status: "PUBLISHED", views: 132, updated: "2025-12-14", latitude: 35.7422, longitude: 51.3348,
    metro: { name: "Punak", min: 6, dist: 450 }, agent: "neda", agency: "sarv",
    model: {
      state: "FAILED", file: "punak-5-v1.glb", sizeMb: 84, levels: 8, revision: 1,
      failureReason: "Textures stayed above 80 MB after transcode",
    },
  },
  {
    ref: "D-1048", streetAddress: "Apt 2, 44 Golestan, Shahrak-e Gharb", neighborhood: "Shahrak-e Gharb", districtNo: 2,
    areaM2: 205, bedrooms: 4, bathrooms: 3, floor: 2, floorsTotal: 6, builtYear: 2021, dealType: "PRE_SALE",
    price: 28_000_000_000, ppsqm: 136_585_365, parking: 2, storage: 2, facing: "South", serviceCharge: 1_300_000,
    status: "DRAFT", views: 0, updated: "2025-12-20", latitude: 35.762, longitude: 51.3563,
    metro: { name: "Shahrak-e Gharb", min: 7, dist: 540 }, agent: "mina", agency: "daneshvar",
    model: { state: "READY", file: "shahrak-golestan-v1.glb", sizeMb: 5.4, levels: 6, tris: 101_400, atlases: 6, revision: 1 },
  },
  {
    ref: "D-1049", streetAddress: "No. 15, Yadegar Alley, Farmanieh", neighborhood: "Farmanieh", districtNo: 3,
    areaM2: 260, bedrooms: 4, bathrooms: 4, floor: 3, floorsTotal: 4, builtYear: 2016, dealType: "SALE",
    price: 49_400_000_000, ppsqm: 190_000_000, parking: 3, storage: 1, facing: "South", serviceCharge: 1_600_000,
    status: "DRAFT", views: 0, updated: "2025-12-17", latitude: 35.7887, longitude: 51.4483,
    metro: { name: "Farmanieh", min: 10, dist: 800 }, agent: "pouya", agency: "daneshvar",
  },
  {
    ref: "D-1018", streetAddress: "Unit 3, 12 Abbas Abad, Resalat", neighborhood: "Abbas Abad", districtNo: 3,
    areaM2: 132, bedrooms: 3, bathrooms: 2, floor: 3, floorsTotal: 9, builtYear: 2014, dealType: "SALE",
    price: 16_500_000_000, ppsqm: 125_000_000, parking: 1, storage: 1, facing: "West", serviceCharge: 900_000,
    status: "PUBLISHED", views: 84, updated: "2025-12-09", latitude: 35.7423, longitude: 51.4198,
    metro: { name: "Abbas Abad", min: 4, dist: 310 }, agent: "sara", agency: "daneshvar",
  },
  {
    ref: "D-1014", streetAddress: "No. 8, Tehranpars 4th Square", neighborhood: "Tehranpars", districtNo: 4,
    areaM2: 75, bedrooms: 2, bathrooms: 1, floor: 2, floorsTotal: 4, builtYear: 2003, dealType: "RENT",
    deposit: 500_000_000, rent: 12_000_000, parking: 1, storage: 0, facing: "South-East", serviceCharge: 520_000,
    status: "PUBLISHED", views: 96, updated: "2025-12-13", latitude: 35.7331, longitude: 51.4895,
    metro: { name: "Tehranpars", min: 5, dist: 390 }, agent: "kaveh", agency: "sarv",
    model: { state: "READY", file: "tehranpars-4-v1.glb", sizeMb: 1.1, levels: 4, tris: 38_900, atlases: 2, revision: 1 },
  },
  {
    ref: "D-1050", streetAddress: "No. 14, Vanak Circle", neighborhood: "Vanak", districtNo: 6,
    areaM2: 150, bedrooms: 3, bathrooms: 2, floor: 2, floorsTotal: 5, builtYear: 2011, dealType: "EXCHANGE",
    price: 2_400_000_000, exchangeNote: "Will accept a two-bedroom apartment in District 2 or 3; the difference is paid in cash at transfer.",
    parking: 1, storage: 1, facing: "South", serviceCharge: 850_000,
    status: "PUBLISHED", views: 37, updated: "2025-12-22", latitude: 35.7575, longitude: 51.4106,
    metro: { name: "Vanak", min: 2, dist: 150 }, agent: "mina", agency: "daneshvar",
  },
  {
    ref: "D-1051", streetAddress: "No. 6, Aghdasieh 5th Street", neighborhood: "Aghdasieh", districtNo: 1,
    areaM2: 160, bedrooms: 3, bathrooms: 2, floor: 5, floorsTotal: 7, builtYear: 2018, dealType: "RENT",
    deposit: 6_000_000_000, parking: 2, storage: 1, facing: "South-West", serviceCharge: 1_000_000,
    status: "PUBLISHED", views: 58, updated: "2025-12-22", latitude: 35.8162, longitude: 51.473,
    metro: { name: "Niavaran", min: 12, dist: 900 }, agent: "pouya", agency: "daneshvar",
  },
];

const pad = (value: number) => String(value).padStart(2, "0");
const big = (value: number | undefined) => (value == null ? null : BigInt(value));
const atTehran = (iso: string) => new Date(`${iso}T10:00:00+03:30`);

const main = async () => {
  // Idempotent: wipe in foreign-key order, then insert.
  await db.listingDailyStat.deleteMany();
  await db.inquiry.deleteMany();
  await db.favorite.deleteMany();
  await db.savedSearch.deleteMany();
  await db.media.deleteMany();
  await db.modelLevel.deleteMany();
  await db.propertyModel.deleteMany();
  await db.property.deleteMany();
  await db.user.deleteMany();
  await db.agency.deleteMany();
  await db.district.deleteMany();
  await db.city.deleteMany();
  await db.country.deleteMany();

  const iran = await db.country.create({
    data: {
      code: "ir", name: "Iran", currency: "IRT", currencyLabel: "Toman", currencyMinorUnits: 0,
      defaultLocale: "fa-IR", direction: "RTL",
      enabledDealTypes: ["SALE", "RENT", "PRE_SALE", "EXCHANGE"],
      mapProvider: null, isActive: true, position: 1,
    },
  });
  const turkiye = await db.country.create({
    data: {
      code: "tr", name: "Türkiye", currency: "TRY", currencyLabel: "TRY", currencyMinorUnits: 2,
      defaultLocale: "tr-TR", direction: "LTR", enabledDealTypes: ["SALE", "RENT"],
      mapProvider: null, isActive: true, position: 2,
    },
  });

  const tehran = await db.city.create({
    data: { countryId: iran.id, name: "Tehran", province: "Tehran", slug: "tehran" },
  });
  await db.city.create({
    data: { countryId: turkiye.id, name: "Istanbul", province: "Istanbul", slug: "istanbul" },
  });
  const istanbul = await db.city.findUniqueOrThrow({ where: { countryId_slug: { countryId: turkiye.id, slug: "istanbul" } } });

  const districts = new Map<number, string>();
  for (let number = 1; number <= 22; number += 1) {
    const district = await db.district.create({
      data: { cityId: tehran.id, number, name: `District ${number}`, slug: `district-${number}` },
    });
    districts.set(number, district.id);
  }
  await db.district.create({
    data: { cityId: istanbul.id, number: null, name: "Beşiktaş", slug: "besiktas" },
  });

  const daneshvar = await db.agency.create({
    data: {
      name: "Daneshvar Properties", slug: "daneshvar-properties", status: "VERIFIED",
      phone: "+982188000100", cityId: tehran.id, verifiedAt: atTehran("2025-11-02"),
    },
  });
  const sarv = await db.agency.create({
    data: {
      name: "Sarv Estates", slug: "sarv-estates", status: "VERIFIED",
      phone: "+982188000200", cityId: tehran.id, verifiedAt: atTehran("2025-11-17"),
    },
  });

  const userSeeds: { key: string; name: string; email: string; role: "AGENCY_ADMIN" | "AGENT" | "PLATFORM_ADMIN"; agencyId: string | null }[] = [
    { key: "platform", name: "Darya Tehrani", email: "platform@datum.example", role: "PLATFORM_ADMIN", agencyId: null },
    { key: "nima", name: "Nima Daneshvar", email: "nima@daneshvar.example", role: "AGENCY_ADMIN", agencyId: daneshvar.id },
    { key: "mina", name: "Mina Ahmadi", email: "mina@daneshvar.example", role: "AGENT", agencyId: daneshvar.id },
    { key: "sara", name: "Sara Rahimi", email: "sara@daneshvar.example", role: "AGENT", agencyId: daneshvar.id },
    { key: "pouya", name: "Pouya Naderi", email: "pouya@daneshvar.example", role: "AGENT", agencyId: daneshvar.id },
    { key: "roya", name: "Roya Sarv", email: "roya@sarvestates.example", role: "AGENCY_ADMIN", agencyId: sarv.id },
    { key: "kaveh", name: "Kaveh Sadeghi", email: "kaveh@sarvestates.example", role: "AGENT", agencyId: sarv.id },
    { key: "neda", name: "Neda Farahani", email: "neda@sarvestates.example", role: "AGENT", agencyId: sarv.id },
  ];
  // Every seeded agency account signs in to the dashboard with this password (see README/QA).
  // Override with DATUM_SEED_PASSWORD before seeding if a different hash is wanted.
  const seedPassword = process.env["DATUM_SEED_PASSWORD"] ?? "datum-demo-2025";
  const passwordHash = await bcrypt.hash(seedPassword, 10);
  const users = await Promise.all(
    userSeeds.map((user) =>
      db.user.create({
        data: {
          name: user.name,
          email: user.email,
          role: user.role,
          agencyId: user.agencyId,
          locale: "fa-IR",
          phone: null,
          passwordHash,
        },
      }),
    ),
  );
  const userIdByKey = new Map(users.map((user, index) => [userSeeds[index]?.key ?? "", user.id]));

  const propertyIdByRef = new Map<string, string>();

  for (const seed of listings) {
    const updatedAt = atTehran(seed.updated);
    const createdAt = new Date(updatedAt.getTime() - 12 * 86_400_000);
    const publishedAt = seed.status === "PUBLISHED" ? updatedAt : null;
    const metroPoint = offsetFrom(seed.latitude, seed.longitude, seed.metro.dist);

    const property = await db.property.create({
      data: {
        ref: seed.ref,
        agencyId: seed.agency === "daneshvar" ? daneshvar.id : sarv.id,
        agentId: userIdByKey.get(seed.agent) ?? null,
        countryId: iran.id,
        districtId: districts.get(seed.districtNo) ?? tehran.id,
        status: seed.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        dealType: seed.dealType,
        streetAddress: seed.streetAddress,
        neighborhood: seed.neighborhood,
        latitude: seed.latitude,
        longitude: seed.longitude,
        pinAccuracy: "EXACT",
        metroName: seed.metro.name,
        metroWalkMin: seed.metro.min,
        metroDistanceM: seed.metro.dist,
        metroLat: metroPoint.lat,
        metroLng: metroPoint.lng,
        areaM2: seed.areaM2,
        bedrooms: seed.bedrooms,
        bathrooms: seed.bathrooms,
        floor: seed.floor,
        floorsTotal: seed.floorsTotal,
        builtYear: seed.builtYear,
        parking: seed.parking,
        storage: seed.storage,
        facing: seed.facing,
        currency: "IRT",
        priceAmount: big(seed.price),
        depositAmount: big(seed.deposit),
        rentAmount: big(seed.rent),
        pricePerM2Amount: big(seed.ppsqm),
        serviceChargeAmount: big(seed.serviceCharge),
        exchangeNote: seed.exchangeNote ?? null,
        publishedAt,
        createdAt,
        updatedAt,
      },
    });
    propertyIdByRef.set(seed.ref, property.id);

    if (seed.model) {
      const model = seed.model;
      const processedAt = model.state === "PROCESSING" ? null : updatedAt;
      const modelRow = await db.propertyModel.create({
        data: {
          propertyId: property.id,
          status: model.state,
          fileName: model.file,
          storageKey: `models/${seed.ref}/${model.file}`,
          sourceKey: null,
          fileSizeBytes: Math.round(model.sizeMb * 1024 * 1024),
          format: "glb",
          revision: model.revision,
          authorName: null,
          triangles: model.state === "READY" ? model.tris : null,
          textureAtlases: model.state === "READY" ? model.atlases : null,
          textureMaxEdge: model.state === "READY" ? 2048 : null,
          levelsCount: model.levels,
          failureReason: model.state === "FAILED" ? model.failureReason : null,
          uploadedById: userIdByKey.get(seed.agent) ?? null,
          processedAt,
          createdAt,
          updatedAt,
        },
      });
      await db.modelLevel.createMany({
        data: Array.from({ length: model.levels }, (_, index) => ({
          modelId: modelRow.id,
          nodeName: `L${pad(index + 1)}_Massing`,
          levelIndex: index + 1,
          storeyLabel: `LEVEL ${pad(index + 1)}`,
          unitsCount: 2,
          areaM2: seed.areaM2,
        })),
      });
    }

    if (seed.views > 0) {
      const weights = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8];
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      let allocated = 0;
      const rows = weights.map((weight, index) => {
        const isLast = index === weights.length - 1;
        const views = isLast
          ? seed.views - allocated
          : Math.floor((seed.views * weight) / totalWeight);
        allocated += views;
        const day = new Date(Date.UTC(2025, 11, 10 + index));
        return { propertyId: property.id, day, views, inquiries: 0 };
      });
      await db.listingDailyStat.createMany({ data: rows });
    }
  }

  const inquiries = [
    { ref: "D-1042", name: "Sahar M.", phone: "+989120000101", status: "NEW" as const, message: "Is the model cut by floor available in the listing? I would like to see the third storey.", replyNote: null, repliedAt: null },
    { ref: "D-1042", name: "Ali R.", phone: "+989120000102", status: "REPLIED" as const, message: "Can we visit on Saturday morning?", replyNote: "Booked for Saturday 10:00.", repliedAt: atTehran("2025-12-22") },
    { ref: "D-1044", name: "Mahsa K.", phone: "+989120000103", status: "NEW" as const, message: "Is the monthly rent negotiable for a two-year lease?", replyNote: null, repliedAt: null },
    { ref: "D-1039", name: "Reza T.", phone: "+989120000104", status: "OPENED" as const, message: "Which floor is the unit on and is parking included?", replyNote: null, repliedAt: null },
    { ref: "D-1027", name: "Niloofar B.", phone: "+989120000105", status: "CLOSED" as const, message: "Is the apartment available from January?", replyNote: "Rented from 1 January.", repliedAt: atTehran("2025-12-15") },
  ];
  for (const [index, inquiry] of inquiries.entries()) {
    const propertyId = propertyIdByRef.get(inquiry.ref);
    if (!propertyId) continue;
    const createdAt = atTehran("2025-12-21");
    await db.inquiry.create({
      data: {
        propertyId,
        name: inquiry.name,
        phone: inquiry.phone,
        email: null,
        message: inquiry.message,
        status: inquiry.status,
        source: "property page",
        replyNote: inquiry.replyNote,
        repliedAt: inquiry.repliedAt,
        createdAt: new Date(createdAt.getTime() + index * 3_600_000),
        updatedAt: atTehran("2025-12-22"),
      },
    });
  }

  const counts = {
    countries: await db.country.count(),
    cities: await db.city.count(),
    districts: await db.district.count(),
    agencies: await db.agency.count(),
    users: await db.user.count(),
    properties: await db.property.count(),
    published: await db.property.count({ where: { status: "PUBLISHED" } }),
    models: await db.propertyModel.count(),
    levels: await db.modelLevel.count(),
    inquiries: await db.inquiry.count(),
    statRows: await db.listingDailyStat.count(),
  };
  console.log("seeded:", JSON.stringify(counts));
};

await main();
await db.$disconnect();
