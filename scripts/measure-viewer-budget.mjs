// Measures the viewer JS added by the Phase 4 stage, in gzipped bytes (spec budget:
// ≤ 320 kB gzipped). Compares the JS requested on a READY stage page against the same
// page shell with the stage disabled (FAILED model listing), so only the dynamic viewer
// chunk chain counts. Needs a running production server (next start) on :3100.
//
// Usage: bun scripts/measure-viewer-budget.mjs [base=http://127.0.0.1:3100]
import { chromium } from "@playwright/test";
import { gzipSync } from "node:zlib";

const base = process.argv[2] ?? "http://127.0.0.1:3100";

const collectJs = async (path) => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const urls = new Set();
  page.on("response", (response) => {
    const url = response.url();
    if (/\/(_next\/static\/chunks|_next\/static\/media)\/.*\.js(\?|$)/.test(url)) urls.add(url.split("?")[0]);
  });
  await page.goto(`${base}${path}`, { waitUntil: "domcontentloaded" });
  if (path.includes("D-1042")) {
    await page.waitForFunction(() => Boolean(window.__datumStage && window.__datumStage.ready), null, {
      timeout: 45000,
    });
  } else {
    await page.waitForTimeout(2000);
  }
  await page.waitForTimeout(800);
  await browser.close();
  return urls;
};

const shellUrls = await collectJs("/ir/property/D-1022");
const stageUrls = await collectJs("/ir/property/D-1042");
const viewerUrls = [...stageUrls].filter((url) => !shellUrls.has(url));

const rows = [];
let totalRaw = 0;
let totalGz = 0;
for (const url of viewerUrls) {
  const response = await fetch(url);
  const body = Buffer.from(await response.arrayBuffer());
  const gz = gzipSync(body, { level: 9 }).byteLength;
  totalRaw += body.byteLength;
  totalGz += gz;
  rows.push({ file: url.replace(`${base}/_next/static/`, "_next/static/"), rawKb: +(body.byteLength / 1024).toFixed(1), gzKb: +(gz / 1024).toFixed(1) });
}
rows.sort((a, b) => b.gzKb - a.gzKb);

const budgetKb = 320;
console.log(
  JSON.stringify(
    {
      viewerChunks: rows,
      totalRawKb: +(totalRaw / 1024).toFixed(1),
      totalGzKb: +(totalGz / 1024).toFixed(1),
      budgetGzKb: budgetKb,
      withinBudget: totalGz / 1024 <= budgetKb,
      sharedShellChunks: shellUrls.size,
    },
    null,
    1,
  ),
);
if (totalGz / 1024 > budgetKb) process.exitCode = 1;
