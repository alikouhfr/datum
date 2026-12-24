import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@datum/db";
import type { Db } from "@datum/db";
import { createLocalFileStorage } from "./adapters/local-file-storage";
import { createCore } from "./core";
import type { Core } from "./core";

config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const databaseUrl = process.env["DATABASE_URL"];

describe.skipIf(!databaseUrl)("prisma repositories against the seeded database", () => {
  let db: Db;
  let core: Core;

  beforeAll(() => {
    if (!databaseUrl) throw new Error("DATABASE_URL is required for the integration suite");
    db = createDb(databaseUrl);
    core = createCore(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  const iranMarket = async () => {
    const market = await core.country.getMarket("ir");
    if (!market) throw new Error("iran market missing from seed");
    return market;
  };

  it("lists active markets in position order with their money and deal config", async () => {
    const markets = await core.country.listActiveMarkets();
    expect(markets.map((entry) => entry.code)).toEqual(["ir", "tr"]);
    expect(markets[0]).toMatchObject({
      currency: "IRT",
      currencyLabel: "Toman",
      currencyMinorUnits: 0,
      direction: "RTL",
      defaultLocale: "fa-IR",
    });
    expect(markets[0]?.enabledDealTypes).toContain("EXCHANGE");
    expect(markets[1]).toMatchObject({ currency: "TRY", currencyMinorUnits: 2, direction: "LTR" });
    expect(markets[1]?.enabledDealTypes).not.toContain("EXCHANGE");
  });

  it("resolves the market from cookie, header, Accept-Language then default", async () => {
    expect((await core.country.resolveMarket({ cookieCode: "tr", headerCountry: "IR", acceptLanguage: "fa" }))?.code).toBe("tr");
    expect((await core.country.resolveMarket({ cookieCode: "xx", headerCountry: "TR" }))?.code).toBe("tr");
    expect((await core.country.resolveMarket({ acceptLanguage: "fa-IR,en;q=0.8" }))?.code).toBe("ir");
    expect((await core.country.resolveMarket({ acceptLanguage: "tr-TR" }))?.code).toBe("tr");
    expect((await core.country.resolveMarket({ acceptLanguage: "en-US" }))?.code).toBe("ir");
    expect((await core.country.resolveMarket({}))?.code).toBe("ir");
  });

  it("returns a market by code and hides unknown codes", async () => {
    expect((await core.country.getMarket("IR"))?.code).toBe("ir");
    expect(await core.country.getMarket("xx")).toBeNull();
  });

  it("counts the seeded inventory per market", async () => {
    const iran = await iranMarket();
    const turkiye = await core.country.getMarket("tr");
    if (!turkiye) throw new Error("seed missing");
    expect(await core.property.counts(iran.id)).toEqual({ total: 14, published: 12 });
    expect(await core.property.counts(turkiye.id)).toEqual({ total: 0, published: 0 });
  });

  it("lists published listings newest first and leaves drafts out", async () => {
    const iran = await iranMarket();
    const published = await core.property.listPublished(iran.id);
    expect(published).toHaveLength(12);
    const refs = published.map((entry) => entry.ref);
    expect(refs).not.toContain("D-1048");
    expect(refs).not.toContain("D-1049");
    expect(await core.property.listPublished(iran.id, { limit: 5 })).toHaveLength(5);
  });

  it("keeps the deal rules and model states in the rows", async () => {
    const iran = await iranMarket();
    const published = await core.property.listPublished(iran.id);
    const byRef = new Map(published.map((entry) => [entry.ref, entry]));

    const exchange = byRef.get("D-1050");
    expect(exchange?.dealType).toBe("EXCHANGE");
    expect(exchange?.priceAmount).toBe(2_400_000_000n);
    expect(exchange?.pricePerM2Amount).toBeNull();
    expect(exchange?.exchangeNote).toContain("two-bedroom apartment");

    const fullDeposit = byRef.get("D-1051");
    expect(fullDeposit?.dealType).toBe("RENT");
    expect(fullDeposit?.depositAmount).toBe(6_000_000_000n);
    expect(fullDeposit?.rentAmount).toBeNull();

    expect(byRef.get("D-1022")?.modelStatus).toBe("FAILED");
    expect(byRef.get("D-1046")?.modelStatus).toBe("PROCESSING");
    expect(published.filter((entry) => entry.modelStatus === "READY")).toHaveLength(6);
    expect(published.filter((entry) => entry.agencySlug === "sarv-estates")).toHaveLength(3);
    expect(published.every((entry) => entry.agencyStatus === "VERIFIED")).toBe(true);
    expect(byRef.get("D-1042")?.pricePerM2Amount).toBe(96_216_216n);
    expect(byRef.get("D-1042")?.areaM2).toBe(185);
  });

  it("filters by deal, district, text, bedrooms, area, price range and model", async () => {
    const iran = await iranMarket();
    const refs = async (filters: Parameters<Core["property"]["search"]>[1]) =>
      (await core.property.search(iran.id, filters)).listings.map((entry) => entry.ref);

    expect(await refs({ deal: "EXCHANGE" })).toEqual(["D-1050"]);
    expect(await refs({ deal: "RENT" })).toHaveLength(5);
    expect((await refs({ district: "district-6" })).sort()).toEqual(["D-1044", "D-1050"].sort());
    expect(await refs({ q: "Gisha" })).toEqual(["D-1027"]);
    expect(await refs({ q: "sarv" })).toEqual(["D-1042"]);
    expect(await refs({ bedrooms: 3 })).toHaveLength(7);
    expect(await refs({ minArea: 200 })).toEqual(["D-1031"]);
    expect(await refs({ maxArea: 100 })).toHaveLength(3);
    expect((await refs({ minPrice: "6000000000", maxPrice: "10000000000" })).sort()).toEqual(
      ["D-1022", "D-1051"].sort(),
    );
    expect(await refs({ model: true })).toHaveLength(6);
    expect(await refs({ deal: "SALE", q: "Zafaraniyeh" })).toEqual(["D-1039"]);
  });

  it("sorts by price per m² with nulls last, area, model-first and newest", async () => {
    const iran = await iranMarket();

    const ppsqm = (await core.property.search(iran.id, { sort: "ppsqm-asc" })).listings;
    expect(ppsqm[0]?.ref).toBe("D-1022");
    expect(ppsqm.slice(-6).every((entry) => entry.pricePerM2Amount === null)).toBe(true);

    const area = (await core.property.search(iran.id, { sort: "area-desc" })).listings;
    expect(area[0]?.ref).toBe("D-1031");

    const modelFirst = (await core.property.search(iran.id, { sort: "model-first" })).listings;
    expect(modelFirst.slice(0, 6).every((entry) => entry.modelStatus === "READY")).toBe(true);
    expect(modelFirst.slice(6).every((entry) => entry.modelStatus !== "READY")).toBe(true);

    const newest = (await core.property.search(iran.id, {})).listings;
    expect(newest[0]?.ref).toBe("D-1051");
  });

  it("loads a published listing by ref with its model record, and hides drafts and other markets", async () => {
    const iran = await iranMarket();
    const detail = await core.property.getByRef(iran.id, "d-1042");
    expect(detail).not.toBeNull();
    expect(detail).toMatchObject({
      ref: "D-1042",
      modelFileName: "sarvgharbi-v3.glb",
      modelLevelsCount: 6,
      metroName: "Sarv",
      metroWalkMin: 7,
      parking: 2,
      agentName: "Mina Ahmadi",
      agencyStatus: "VERIFIED",
    });
    // Triangle count is whatever the model row holds: the seeded value or the Draco output.
    expect(detail?.modelTriangles).toBeGreaterThan(0);
    expect(detail?.metroLat).toBeCloseTo(35.764366, 4);
    expect(detail?.metroLng).toBeCloseTo(51.368511, 4);
    expect(detail?.builtYear).toBe(2019);
    expect(detail?.serviceChargeAmount).toBe(1_200_000n);

    expect(await core.property.getByRef(iran.id, "D-1048")).toBeNull();
    const turkiye = await core.country.getMarket("tr");
    if (!turkiye) throw new Error("seed missing");
    expect(await core.property.getByRef(turkiye.id, "D-1042")).toBeNull();
  });

  it("lists districts per country in display order", async () => {
    const iran = await iranMarket();
    const iranDistricts = await core.property.districts(iran.id);
    expect(iranDistricts).toHaveLength(22);
    expect(iranDistricts[0]).toMatchObject({ number: 1, name: "District 1", slug: "district-1" });

    const turkiye = await core.country.getMarket("tr");
    if (!turkiye) throw new Error("seed missing");
    const trDistricts = await core.property.districts(turkiye.id);
    expect(trDistricts).toHaveLength(1);
    expect(trDistricts[0]).toMatchObject({ number: null, name: "Beşiktaş", slug: "besiktas" });
  });

  it("finds agencies by slug and scopes listings to an agency", async () => {
    const iran = await iranMarket();
    const daneshvar = await core.agency.findBySlug("daneshvar-properties");
    expect(daneshvar).toMatchObject({ name: "Daneshvar Properties", status: "VERIFIED", cityName: "Tehran" });
    expect(daneshvar?.countryId).toBe(iran.id);
    expect(await core.agency.findBySlug("missing-agency")).toBeNull();

    if (!daneshvar) throw new Error("agency missing");
    const listings = await core.property.listPublished(iran.id, { agencyId: daneshvar.id });
    expect(listings).toHaveLength(9);
    expect(listings.every((entry) => entry.agencySlug === "daneshvar-properties")).toBe(true);
  });

  it("stores an inquiry through the service and cleans it up", async () => {
    const iran = await iranMarket();
    const detail = await core.property.getByRef(iran.id, "D-1042");
    if (!detail) throw new Error("listing missing");
    const created = await core.inquiry.submit({
      propertyId: detail.id,
      name: "Sahar M.",
      phone: "+989120000999",
      email: "",
      message: "Is the model cut by floor available for the third storey?",
    });
    const row = await db.inquiry.findUnique({ where: { id: created.id } });
    expect(row).toMatchObject({
      propertyId: detail.id,
      name: "Sahar M.",
      phone: "+989120000999",
      email: null,
      status: "NEW",
      source: "property page",
    });
    expect(row?.message).toContain("third storey");
    await db.inquiry.delete({ where: { id: created.id } });
  });

  it("loads the model stage record with its levels for a published listing", async () => {
    const iran = await iranMarket();
    const stage = await core.property.getModelStage(iran.id, "d-1042");
    expect(stage).not.toBeNull();
    // Assert the row's stable facts only: storageKey, triangles and captureKeys change
    // when scripts/model-process.ts has run against the seeded database.
    expect(stage).toMatchObject({
      ref: "D-1042",
      status: "READY",
      fileName: "sarvgharbi-v3.glb",
      format: "glb",
      levelsCount: 6,
      revision: 3,
    });
    expect(stage?.storageKey).toMatch(/^models\/D-1042\/.*sarvgharbi-v3\.glb$|^models\/D-1042\/r3\/model\.glb$/);
    expect(stage?.triangles).toBeGreaterThan(0);
    expect(stage?.captureKeys).toEqual(expect.any(Array));
    expect(stage?.levels).toHaveLength(6);
    expect(stage?.levels[0]).toMatchObject({ levelIndex: 1, storeyLabel: "LEVEL 01" });
    expect(stage?.levels[0]?.nodeName).toMatch(/^L01_/);
    expect((await core.property.getModelStage(iran.id, "D-1046"))?.status).toBe("PROCESSING");
    expect(await core.property.getModelStage(iran.id, "D-1048")).toBeNull();
    const turkiye = await core.country.getMarket("tr");
    if (!turkiye) throw new Error("seed missing");
    expect(await core.property.getModelStage(turkiye.id, "D-1042")).toBeNull();
  });

  it("reads the agency workspace identity, nav counts and overview from the agency scope", async () => {
    const daneshvar = await core.agency.findBySlug("daneshvar-properties");
    if (!daneshvar) throw new Error("agency missing");
    const identity = await core.workspace.identity(daneshvar.id);
    expect(identity).toMatchObject({
      agencyName: "Daneshvar Properties",
      cityName: "Tehran",
      countryCode: "ir",
      currency: "IRT",
      currencyLabel: "Toman",
      currencyMinorUnits: 0,
      agentCount: 4,
    });
    expect(identity?.enabledDealTypes).toContain("EXCHANGE");

    const nav = await core.workspace.navCounts(daneshvar.id);
    expect(nav.inventory).toBe(11);
    expect(nav.modelQueue).toBeGreaterThanOrEqual(1);

    const overview = await core.workspace.overview(daneshvar.id);
    expect(overview.figures).toMatchObject({ liveListings: 9, totalListings: 11, draftListings: 2 });
    expect(overview.figures.views7d).toBeGreaterThan(0);
    expect(overview.figures.statsThrough).toBeInstanceOf(Date);
    expect(overview.figures.modelReady).toBeGreaterThanOrEqual(5);
    expect(overview.byDistrict.length).toBeGreaterThan(0);
    expect(overview.needsAttention.length).toBeGreaterThan(0);
    expect(overview.needsAttention.every((item) => item.reason.length > 0)).toBe(true);
    expect(overview.modelQueue.some((item) => item.ref === "D-1046" && item.status === "PROCESSING")).toBe(true);

    const sarv = await core.agency.findBySlug("sarv-estates");
    if (!sarv) throw new Error("sarv missing");
    const sarvNav = await core.workspace.navCounts(sarv.id);
    expect(sarvNav.inventory).toBe(3);
  });

  it("scopes inventory and editor records to the signed-in agency", async () => {
    const daneshvar = await core.agency.findBySlug("daneshvar-properties");
    const sarv = await core.agency.findBySlug("sarv-estates");
    const iran = await iranMarket();
    if (!daneshvar || !sarv) throw new Error("agencies missing");

    const inventory = await core.workspace.inventory(daneshvar.id, {});
    expect(inventory.rows).toHaveLength(11);
    expect(inventory.counts).toEqual({ all: 11, draft: 2, published: 9, archived: 0 });
    expect(inventory.rows.every((row) => row.views7d >= 0)).toBe(true);

    const filtered = await core.workspace.inventory(daneshvar.id, { q: "Sarv-e Gharbi", district: "district-2", deal: "SALE" });
    expect(filtered.rows.map((row) => row.ref)).toEqual(["D-1042"]);

    const sarvinventory = await core.workspace.inventory(sarv.id, {});
    expect(sarvinventory.rows.map((row) => row.ref).sort()).toEqual(["D-1014", "D-1022", "D-1044"]);

    const draft = await core.workspace.editor(daneshvar.id, "d-1048");
    expect(draft).toMatchObject({ ref: "D-1048", status: "DRAFT" });
    expect(await core.workspace.editor(sarv.id, "D-1048")).toBeNull();
    expect(await core.workspace.editor(daneshvar.id, "D-9999")).toBeNull();

    const districts = await core.workspace.districts(iran.id);
    expect(districts.length).toBe(22);
  });

  it("creates a draft, saves every step, enforces publish rules, stores a photo and publishes", async () => {
    const daneshvar = await core.agency.findBySlug("daneshvar-properties");
    const iran = await iranMarket();
    if (!daneshvar) throw new Error("agency missing");
    const mina = await db.user.findFirstOrThrow({ where: { email: "mina@daneshvar.example" } });
    const districts = await core.workspace.districts(iran.id);
    const district = districts[0];
    if (!district) throw new Error("district missing");

    const storageRoot = await mkdtemp(join(tmpdir(), "datum-core-media-"));
    const storage = createLocalFileStorage({ root: storageRoot, secret: "test-secret" });
    const workspaceCore = createCore(db, { storage });

    const created = await workspaceCore.workspace.createDraft(daneshvar.id, mina.id, {
      streetAddress: "No. 21, Test Lane",
      neighborhood: "Saadat Abad",
      unitLabel: undefined,
      postalCode: undefined,
      dealType: "RENT",
      districtId: district.id,
      areaM2: 120,
      bedrooms: 2,
      bathrooms: 1,
    });
    expect(created.ref).toMatch(/^D-\d{4}$/);

    try {
      let record = await workspaceCore.workspace.editor(daneshvar.id, created.ref);
      expect(record).toMatchObject({
        ref: created.ref,
        status: "DRAFT",
        dealType: "RENT",
        currency: "IRT",
        streetAddress: "No. 21, Test Lane",
        districtId: district.id,
      });

      expect(
        await workspaceCore.workspace.saveBasics(daneshvar.id, created.ref, {
          streetAddress: "No. 21, Test Lane, Unit 2",
          neighborhood: undefined,
          unitLabel: "Unit 2",
          postalCode: undefined,
          dealType: "RENT",
        }),
      ).toBe(true);
      expect(
        await workspaceCore.workspace.saveLocation(daneshvar.id, created.ref, {
          districtId: district.id,
          latitude: 35.7672,
          longitude: 51.3735,
          pinAccuracy: "EXACT",
          metroName: "Sarv",
          metroWalkMin: 6,
          metroDistanceM: 480,
        }),
      ).toBe(true);
      expect(
        await workspaceCore.workspace.saveSpecs(daneshvar.id, created.ref, {
          areaM2: 120,
          bedrooms: 2,
          bathrooms: 1,
          floor: 2,
          floorsTotal: 5,
          builtYear: 2018,
          parking: 1,
          storage: 1,
          facing: "South",
        }),
      ).toBe(true);

      // Full deposit (no monthly rent) saves; price per m² stays null for a rent.
      expect(
        await workspaceCore.workspace.savePricing(daneshvar.id, created.ref, {
          dealType: "RENT",
          priceAmount: null,
          depositAmount: "500000000",
          rentAmount: "0",
          serviceChargeAmount: "1200000",
          exchangeNote: null,
        }),
      ).toBe(true);
      record = await workspaceCore.workspace.editor(daneshvar.id, created.ref);
      expect(record).toMatchObject({
        depositAmount: 500_000_000n,
        rentAmount: null,
        priceAmount: null,
        pricePerM2Amount: null,
        serviceChargeAmount: 1_200_000n,
      });

      // Sale pricing derives the per-m² figure from the price and the area; the deal type
      // is saved on the Basics step first.
      await workspaceCore.workspace.saveBasics(daneshvar.id, created.ref, {
        streetAddress: "No. 21, Test Lane, Unit 2",
        neighborhood: undefined,
        unitLabel: "Unit 2",
        postalCode: undefined,
        dealType: "SALE",
      });
      expect(
        await workspaceCore.workspace.savePricing(daneshvar.id, created.ref, {
          dealType: "SALE",
          priceAmount: String(17_800_000_000),
          depositAmount: "500000000",
          rentAmount: null,
          serviceChargeAmount: null,
          exchangeNote: "ignored",
        }),
      ).toBe(true);
      record = await workspaceCore.workspace.editor(daneshvar.id, created.ref);
      expect(record).toMatchObject({
        dealType: "SALE",
        priceAmount: 17_800_000_000n,
        depositAmount: null,
        exchangeNote: null,
      });
      expect(record?.pricePerM2Amount).toBe(BigInt(Math.round(17_800_000_000 / 120)));

      // Back to rent for the publish flow; publishing without a photo is refused.
      await workspaceCore.workspace.saveBasics(daneshvar.id, created.ref, {
        streetAddress: "No. 21, Test Lane, Unit 2",
        neighborhood: undefined,
        unitLabel: "Unit 2",
        postalCode: undefined,
        dealType: "RENT",
      });
      await workspaceCore.workspace.savePricing(daneshvar.id, created.ref, {
        dealType: "RENT",
        priceAmount: null,
        depositAmount: "500000000",
        rentAmount: null,
        serviceChargeAmount: null,
        exchangeNote: null,
      });
      const blocked = await workspaceCore.workspace.publish(daneshvar.id, created.ref);
      expect(blocked.ok).toBe(false);
      expect(blocked.checks.filter((check) => !check.ok).map((check) => check.key)).toEqual(["media"]);

      const photoBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
      const uploaded = await workspaceCore.workspace.addMedia(daneshvar.id, created.ref, {
        kind: "PHOTO",
        fileName: "front.png",
        mimeType: "image/png",
        alt: "Front facade",
        data: photoBytes,
      });
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) throw new Error("upload failed");
      expect(uploaded.media.storageKey).toMatch(new RegExp(`^media/${created.ref}/`));
      expect(await storage.get(uploaded.media.storageKey)).toMatchObject({ contentType: "image/png" });

      // Another agency cannot upload to or publish this listing.
      const sarv = await core.agency.findBySlug("sarv-estates");
      if (sarv) {
        const foreign = await workspaceCore.workspace.addMedia(sarv.id, created.ref, {
          kind: "PHOTO",
          fileName: "x.png",
          mimeType: "image/png",
          alt: null,
          data: photoBytes,
        });
        expect(foreign.ok).toBe(false);
        expect((await workspaceCore.workspace.publish(sarv.id, created.ref)).notFound).toBe(true);
      }

      const published = await workspaceCore.workspace.publish(daneshvar.id, created.ref);
      expect(published.ok).toBe(true);
      record = await workspaceCore.workspace.editor(daneshvar.id, created.ref);
      expect(record).toMatchObject({ status: "PUBLISHED" });
      expect(record?.publishedAt).toBeInstanceOf(Date);
      expect(record?.version).toBe(1);

      expect(await workspaceCore.workspace.removeMedia(daneshvar.id, created.ref, uploaded.media.id)).toBe(true);
      expect(await storage.get(uploaded.media.storageKey)).toBeNull();
    } finally {
      await db.property.deleteMany({ where: { ref: created.ref } });
      await rm(storageRoot, { recursive: true, force: true });
    }
  });

  it("verifies seeded agency credentials against the bcrypt hash", async () => {
    const user = await core.account.verifyCredentials("Nima@Daneshvar.example", "datum-demo-2025");
    expect(user).toMatchObject({ name: "Nima Daneshvar", role: "AGENCY_ADMIN", agencyName: "Daneshvar Properties" });
    expect(await core.account.verifyCredentials("nima@daneshvar.example", "wrong-password")).toBeNull();
    expect(await core.account.verifyCredentials("nobody@daneshvar.example", "datum-demo-2025")).toBeNull();
  });
});
