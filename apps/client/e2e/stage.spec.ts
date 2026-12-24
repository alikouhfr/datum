import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Phase 4 stage e2e. The fixture model (D-1042, sarvgharbi-v3.glb) is processed by
// scripts/model-process.ts before these run: 6 storeys, compressed to a few dozen KB,
// four rendered images. Cut plane for level n is storeyTop(n) - 0.22:
// 01 3.22, 02 6.22, 03 9.22, 04 12.22, 05 15.22, 06 18.22; All levels parks at maxY + 10 = 29.04.

const BASE = "http://localhost:3100";

const waitForStageReady = async (page: Page): Promise<void> => {
  await page.waitForFunction(
    () => {
      const handle = (window as unknown as { __datumStage?: { ready: boolean } }).__datumStage;
      return Boolean(handle?.ready);
    },
    null,
    { timeout: 45_000 },
  );
};

const planeConstant = async (page: Page): Promise<number> =>
  page.evaluate(() =>
    (window as unknown as { __datumStage: { planeConstant: () => number } }).__datumStage.planeConstant(),
  );

const polarAngle = async (page: Page): Promise<number> =>
  page.evaluate(() =>
    (window as unknown as { __datumStage: { polarAngle: () => number } }).__datumStage.polarAngle(),
  );

test("the stage serialises the poster in SSR HTML, protects files with signed links and activates without layout shift", async ({
  page,
  request,
}) => {
  const html = await (await request.get("/ir/property/D-1042")).text();
  expect(html).toContain("data-stage-root");
  expect(html).toContain("data-stage-poster");
  expect(html).toContain('src="/api/files/models/D-1042/r3/poster.jpg?exp=');
  expect(html).not.toContain("<canvas");
  expect(html).not.toContain("WebGLRenderer");

  const posterMatch = html.match(/\/api\/files\/models\/D-1042\/r\d+\/poster\.jpg\?exp=\d+&amp;sig=[\w-]+/);
  expect(posterMatch, "poster signed URL in the SSR HTML").not.toBeNull();
  // The poster URL is a real img src (HTML-escaped &amp;); the model URL rides in the RSC
  // flight payload for StageActivate, where & is escaped as \u0026.
  const modelMatch = html.match(/\/api\/files\/models\/D-1042\/r\d+\/model\.glb\?exp=\d+(?:&amp;|\\u0026)sig=[\w-]+/);
  expect(modelMatch, "model signed URL in the stage props").not.toBeNull();

  const signedPoster = (posterMatch?.[0] ?? "").replaceAll("&amp;", "&");
  const posterResponse = await request.get(signedPoster);
  expect(posterResponse.status()).toBe(200);
  expect(posterResponse.headers()["content-type"]).toBe("image/jpeg");

  const signedModel = (modelMatch?.[0] ?? "").replace(/&amp;|\\u0026/g, "&");
  const modelResponse = await request.get(signedModel);
  expect(modelResponse.status()).toBe(200);
  expect(modelResponse.headers()["content-type"]).toBe("model/gltf-binary");
  expect((await modelResponse.body()).byteLength).toBeGreaterThan(1000);

  // The route refuses anything without a valid signature.
  const bareKey = (modelMatch?.[0] ?? "").split("?")[0] ?? "";
  expect((await request.get(bareKey)).status()).toBe(403);
  const tampered = signedModel.replace(/sig=[^&]+/, "sig=AAAA");
  expect((await request.get(tampered)).status()).toBe(403);
  const expired = signedModel.replace(/exp=\d+/, "exp=1");
  expect((await request.get(expired)).status()).toBe(403);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const store = window as unknown as { __cls: number };
    store.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as unknown as { value?: number; hadRecentInput?: boolean };
        if (!shift.hadRecentInput && typeof shift.value === "number") store.__cls += shift.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/ir/property/D-1042");
  await waitForStageReady(page);

  const facts = await page.evaluate(() => {
    const root = document.querySelector("[data-stage-root]");
    const canvas = document.querySelector("[data-stage-viewer] canvas");
    const poster = document.querySelector<HTMLImageElement>("[data-stage-poster] img");
    const handle = (window as unknown as { __datumStage: { levelsCount: number; storeyTops: number[] } }).__datumStage;
    const cls = (window as unknown as { __cls: number }).__cls;
    const box = (el: Element | null): [number, number] => (el ? [el.clientWidth, el.clientHeight] : [0, 0]);
    return {
      rootBox: box(root),
      canvasBox: box(canvas),
      posterLoaded: poster ? poster.complete && poster.naturalWidth > 0 : false,
      levelsCount: handle.levelsCount,
      storeyTops: handle.storeyTops,
      cls,
      chip: document.querySelector(".datum-stage-chip")?.textContent ?? "",
      readout: document.querySelector(".datum-stage-readout")?.textContent ?? "",
    };
  });

  expect(facts.rootBox[1]).toBeGreaterThan(300);
  expect(facts.rootBox[0] / facts.rootBox[1]).toBeCloseTo(1.6, 1);
  expect(Math.abs(facts.canvasBox[0] - facts.rootBox[0])).toBeLessThanOrEqual(1);
  expect(Math.abs(facts.canvasBox[1] - facts.rootBox[1])).toBeLessThanOrEqual(1);
  expect(facts.posterLoaded).toBe(true);
  expect(facts.levelsCount).toBe(6);
  expect(facts.storeyTops.map((top) => Math.round(top * 100) / 100)).toEqual([3.44, 6.44, 9.44, 12.44, 15.44, 18.44]);
  expect(facts.cls).toBeLessThan(0.02);
  expect(facts.chip).toContain("sarvgharbi-v3.glb · GLB 2.0 · Draco");
  expect(facts.readout).toBe("ALL LEVELS · 6 STOREYS · 12 UNITS · 1,110 m²");
  expect(await planeConstant(page)).toBeCloseTo(29.04, 1);
});

test("the HUD cuts by storey, forces the plan cut and switches camera presets", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ir/property/D-1042");
  await waitForStageReady(page);

  const readout = page.locator(".datum-stage-readout");
  await expect(readout).toHaveText("ALL LEVELS · 6 STOREYS · 12 UNITS · 1,110 m²");
  await expect(page.locator('.datum-stage-levels button[aria-pressed="true"]')).toHaveText("All");

  await page.getByRole("group", { name: "Section cut" }).getByRole("button", { name: "03" }).click();
  await expect(readout).toHaveText("LEVEL 03 · 2 UNITS · 185 m²");
  await expect.poll(() => planeConstant(page)).toBeCloseTo(9.22, 1);
  await expect(
    page.getByRole("group", { name: "Section cut" }).getByRole("button", { name: "03" }),
  ).toHaveAttribute("aria-pressed", "true");

  // Cut through the debug handle to the top storey, then back to all levels.
  await page.evaluate(() => {
    (window as unknown as { __datumStage: { setCut: (level: number | null) => void } }).__datumStage.setCut(5);
  });
  await expect(readout).toHaveText("LEVEL 05 · 2 UNITS · 185 m²");
  await expect.poll(() => planeConstant(page)).toBeCloseTo(15.22, 1);

  await page.evaluate(() => {
    (window as unknown as { __datumStage: { setCut: (level: number | null) => void } }).__datumStage.setCut(null);
  });
  await expect(readout).toHaveText("ALL LEVELS · 6 STOREYS · 12 UNITS · 1,110 m²");
  await expect.poll(() => planeConstant(page)).toBeCloseTo(29.04, 1);

  // Plan preset drops the camera on top and forces the level-3 cut.
  await page.getByRole("group", { name: "Camera presets" }).getByRole("button", { name: "Plan" }).click();
  await expect(readout).toHaveText("LEVEL 03 · 2 UNITS · 185 m²");
  await expect.poll(() => polarAngle(page)).toBeLessThan(0.1);
  await expect.poll(() => planeConstant(page)).toBeCloseTo(9.22, 1);
  await expect(
    page.getByRole("group", { name: "Camera presets" }).getByRole("button", { name: "Plan" }),
  ).toHaveAttribute("aria-pressed", "true");

  // Street preset is a near-horizon camera.
  await page.getByRole("group", { name: "Camera presets" }).getByRole("button", { name: "Street" }).click();
  await expect.poll(() => polarAngle(page)).toBeGreaterThan(1.4);

  // Reset clears the cut and returns to the exterior framing.
  await page.getByRole("group", { name: "Camera presets" }).getByRole("button", { name: "Reset" }).click();
  await expect(readout).toHaveText("ALL LEVELS · 6 STOREYS · 12 UNITS · 1,110 m²");
  await expect.poll(() => polarAngle(page)).toBeCloseTo(1.15, 1);
  await expect.poll(() => planeConstant(page)).toBeCloseTo(29.04, 1);
  await expect(
    page.getByRole("group", { name: "Camera presets" }).getByRole("button", { name: "Exterior" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("a WebGL-blocked browser falls back to the stills gallery and can switch stills", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function patched(
      this: HTMLCanvasElement,
      type: string,
      ...rest: never[]
    ): RenderingContext | null {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return original.call(this, type, ...rest);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  const page = await context.newPage();
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/ir/property/D-1042");
  await expect(page.locator(".datum-stage-stills")).toBeVisible();
  await expect(page.locator("[data-stage-viewer]")).toHaveCount(0);
  await expect(page.locator(".datum-stage-stills-note")).toHaveText(
    "3D view is unavailable on this device — showing stills.",
  );

  const still = page.locator(".datum-stage-still");
  await expect(still).toHaveAttribute("alt", "sarvgharbi-v3.glb — Poster");
  const gallery = page.getByRole("group", { name: "Stills" });
  await expect(gallery.getByRole("button")).toHaveText(["Poster", "Exterior", "Street", "Plan"]);
  await expect(gallery.getByRole("button", { name: "Poster" })).toHaveAttribute("aria-pressed", "true");

  await gallery.getByRole("button", { name: "Plan" }).click();
  await expect(still).toHaveAttribute("alt", "sarvgharbi-v3.glb — Plan");
  await expect(gallery.getByRole("button", { name: "Plan" })).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => still.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  expect(pageErrors).toEqual([]);

  await context.close();
});

test("processing and failed models keep the honest stage slot", async ({ page }) => {
  await page.goto("/ir/property/D-1046");
  await expect(page.getByText("Stage placeholder")).toBeVisible();
  await expect(page.getByText("Model processing").first()).toBeVisible();
  await expect(page.locator("[data-stage-root], [data-stage-viewer]")).toHaveCount(0);

  await page.goto("/ir/property/D-1022");
  await expect(page.getByText("Stage placeholder")).toBeVisible();
  await expect(page.getByText("Model failed validation")).toBeVisible();
  await expect(page.locator("[data-stage-root], [data-stage-viewer]")).toHaveCount(0);
});
