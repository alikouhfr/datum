import { expect, test } from "@playwright/test";

test("per-route metadata, Open Graph cards, sitemap, robots and the 404/account robots rules", async ({ page, request }) => {
  await page.goto("/ir");
  await expect(page).toHaveTitle("Property in Iran · Datum");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /published listings in Iran/);

  // App icon set + web manifest
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute("href", "/icon.svg");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/apple-touch-icon.png");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Datum");
  const manifest = (await (await request.get("/manifest.webmanifest")).json()) as {
    name: string;
    theme_color: string;
    background_color: string;
    icons: Array<{ src: string; purpose?: string; sizes?: string }>;
  };
  expect(manifest.name).toBe("Datum — measured property");
  expect(manifest.theme_color).toBe("#DE5120");
  expect(manifest.icons.map((icon) => icon.src)).toEqual(["/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"]);
  expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  const ico = await request.get("/favicon.ico");
  expect(ico.status()).toBe(200);
  expect(ico.headers()["content-type"]).toContain("image/x-icon");
  const appleIcon = await request.get("/apple-touch-icon.png");
  expect(appleIcon.status()).toBe(200);
  expect(appleIcon.headers()["content-type"]).toContain("image/png");
  expect((await appleIcon.body()).byteLength).toBeGreaterThan(500);

  await page.goto("/ir/search?deal=SALE");
  await expect(page).toHaveTitle("Search property in Iran · Datum");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/ir\/search$/);

  await page.goto("/ir/property/D-1042");
  await expect(page).toHaveTitle("No. 12, Sarv-e Gharbi Alley, Saadat Abad · Datum");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /185 m²/);
  const ogImage = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(ogImage).toContain("/api/og?country=ir&ref=D-1042");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "No. 12, Sarv-e Gharbi Alley, Saadat Abad");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  const og = await request.get("/api/og?country=ir&ref=D-1042");
  expect(og.status()).toBe(200);
  expect(og.headers()["content-type"]).toContain("image/png");
  const bytes = await og.body();
  expect(bytes.byteLength).toBeGreaterThan(1000);
  expect([...bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  const ogMarket = await request.get("/api/og?country=ir");
  expect(ogMarket.status()).toBe(200);
  expect(ogMarket.headers()["content-type"]).toContain("image/png");
  const ogAgency = await request.get("/api/og?country=ir&agency=daneshvar-properties");
  expect(ogAgency.status()).toBe(200);
  expect(ogAgency.headers()["content-type"]).toContain("image/png");
  expect((await request.get("/api/og?country=ir&ref=ZZ-9")).status()).toBe(404);

  await page.goto("/ir/agency/daneshvar-properties");
  await expect(page).toHaveTitle("Daneshvar Properties — estate agency in Iran · Datum");
  expect(await page.locator('meta[property="og:image"]').first().getAttribute("content")).toContain(
    "/api/og?country=ir&agency=daneshvar-properties",
  );

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>http://localhost:3100/ir</loc>");
  expect(sitemap).toContain("<loc>http://localhost:3100/ir/search</loc>");
  expect(sitemap).toContain("<loc>http://localhost:3100/ir/property/D-1042</loc>");
  expect(sitemap).toContain("<loc>http://localhost:3100/ir/agency/daneshvar-properties</loc>");
  expect(sitemap).not.toContain("/property/D-1048");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: http://localhost:3100/sitemap.xml");
  expect(robots).toContain("Disallow: /api/");

  await page.goto("/ir/nope");
  await expect(page.getByRole("heading", { level: 1, name: "This page does not exist" })).toBeVisible();
  await expect(page).toHaveTitle("Page not found · Datum");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);

  await page.goto("/ir/account");
  await expect(page).toHaveTitle("Your account · Datum");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});
