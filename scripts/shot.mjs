// Screenshot helper kept in the repo (the scratch harness is pruned between sessions).
// Usage: bun scripts/shot.mjs <url> <out.png> [width=1440] [full|fold] [height=900] [action]
// action: none | plan | cut05 | stills
//   plan   – property stage in the Plan preset (cut forced to level 3)
//   cut05  – property stage cut to storey 05
//   stills – browser with WebGL blocked, showing the stills gallery on its Plan still
// Drives the installed Chrome through Playwright; reports status, overflow, console errors.
import { chromium } from "@playwright/test";

const [url, out, widthArg = "1440", mode = "full", heightArg = "900", action = "none"] = process.argv.slice(2);
if (!url || !out) {
  console.error("usage: bun scripts/shot.mjs <url> <out.png> [width] [full|fold] [height] [none|plan|cut05|stills]");
  process.exit(1);
}

const width = Number(widthArg);
const height = Number(heightArg);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });

if (action === "stills") {
  await context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function patched(type, ...rest) {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return original.call(this, type, ...rest);
    };
  });
}

const page = await context.newPage();
const problems = [];
page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

const response = await page.goto(url, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);

// Give a map on the page its first tiles before the frame is captured.
const hasMap = await page.locator("[data-map-state]").count();
if (hasMap > 0) {
  await page
    .locator("[data-map-state]")
    .first()
    .waitFor({ state: "visible" });
  await page
    .waitForFunction(
      () => {
        const nodes = Array.from(document.querySelectorAll("[data-map-state]"));
        return nodes.length > 0 && nodes.every((node) => node.getAttribute("data-map-state") !== "loading");
      },
      null,
      { timeout: 15000 },
    )
    .catch(() => {});
  await page.waitForTimeout(1600);
}

// Phase 4 stage: wait for the live viewer (or the stills ladder when WebGL is blocked),
// then optionally drive the preset/cut the caller asked for.
const hasStage = await page.locator("[data-stage-root]").count();
if (hasStage > 0) {
  if (action === "stills") {
    await page
      .locator(".datum-stage-stills")
      .waitFor({ state: "visible", timeout: 15000 })
      .catch(() => {});
    const planButton = page.locator(".datum-stage-stills-bar button", { hasText: "Plan" });
    if (await planButton.count()) await planButton.first().click();
    await page
      .waitForFunction(
        () => {
          const img = document.querySelector(".datum-stage-still");
          return img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0;
        },
        null,
        { timeout: 10000 },
      )
      .catch(() => {});
    await page.waitForTimeout(500);
  } else {
    await page
      .waitForFunction(() => Boolean(window.__datumStage && window.__datumStage.ready), null, { timeout: 45000 })
      .catch(() => {});
    if (action === "plan") {
      const plan = page.locator(".datum-stage-presets button", { hasText: "Plan" });
      if (await plan.count()) {
        await plan.first().click();
        await page
          .waitForFunction(() => document.querySelector(".datum-stage-readout")?.textContent?.includes("LEVEL 03"), null, {
            timeout: 5000,
          })
          .catch(() => {});
        await page.waitForTimeout(700);
      }
    } else if (action === "cut05") {
      const level = page.locator(".datum-stage-levels button", { hasText: "05" });
      if (await level.count()) {
        await level.first().click();
        await page.waitForTimeout(500);
      }
    }
    await page.waitForTimeout(600);
  }
}

const metrics = await page.evaluate(() => ({
  scrollHeight: document.documentElement.scrollHeight,
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
}));
await page.screenshot({ path: out, fullPage: mode === "full" });
console.log(
  JSON.stringify({
    out,
    status: response?.status() ?? null,
    ...metrics,
    overflow: metrics.scrollWidth > metrics.clientWidth,
    problems,
  }),
);
await browser.close();
