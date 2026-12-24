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
    const iran = await core.country.getMarket("ir");
    const turkiye = await core.country.getMarket("tr");
    if (!iran || !turkiye) throw new Error("seed missing");
    expect(await core.property.counts(iran.id)).toEqual({ total: 14, published: 12 });
    expect(await core.property.counts(turkiye.id)).toEqual({ total: 0, published: 0 });
  });

  it("lists published listings newest first and leaves drafts out", async () => {
    const iran = await core.country.getMarket("ir");
    if (!iran) throw new Error("seed missing");
    const published = await core.property.listPublished(iran.id);
    expect(published).toHaveLength(12);
    const refs = published.map((entry) => entry.ref);
    expect(refs).not.toContain("D-1048");
    expect(refs).not.toContain("D-1049");
    expect(await core.property.listPublished(iran.id, { limit: 5 })).toHaveLength(5);
  });

  it("keeps the deal rules and model states in the rows", async () => {
    const iran = await core.country.getMarket("ir");
    if (!iran) throw new Error("seed missing");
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
});
