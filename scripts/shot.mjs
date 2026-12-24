// Screenshot helper kept in the repo (the scratch harness is pruned between sessions).
// Usage: bun scripts/shot.mjs <url> <out.png> [width=1440] [full|fold] [height=900]
// Drives the installed Chrome through Playwright; reports status, overflow, console errors.
import { chromium } from "@playwright/test";

const [url, out, widthArg = "1440", mode = "full", heightArg = "900"] = process.argv.slice(2);
if (!url || !out) {
  console.error("usage: bun scripts/shot.mjs <url> <out.png> [width] [full|fold] [height]");
  process.exit(1);
}

const width = Number(widthArg);
const height = Number(heightArg);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const problems = [];
page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

const response = await page.goto(url, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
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
