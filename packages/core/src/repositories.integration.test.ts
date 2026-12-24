import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@datum/db";
import type { Db } from "@datum/db";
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
});
