import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const PASSWORD = "datum-demo-2025";
const CLIENT = "http://127.0.0.1:3100";
let clientProcess: ReturnType<typeof spawn> | null = null;

// The client prod server starts once for the whole file, so these tests run in order in one
// worker — parallel workers would start and kill each other's server on :3100.
test.describe.configure({ mode: "serial" });

const psql = (sql: string): void => {
  const envText = readFileSync(join(process.cwd(), "../../.env"), "utf8");
  const match = /^DATABASE_URL=(.+)$/m.exec(envText);
  if (!match?.[1]) throw new Error("DATABASE_URL missing from .env");
  const url = match[1].trim().replace(/^["']|["']$/g, "");
  const result = spawnSync("psql", [url, "-c", sql], { encoding: "utf8" });
  if (result.status !== 0) console.error(`psql failed: ${result.stderr}`);
};

const resetAgency = (): void => psql("update agencies set status = 'VERIFIED' where slug = 'daneshvar-properties'");
const resetExchange = (): void =>
  psql(
    `update countries set "enabledDealTypes" = ARRAY['SALE','RENT','PRE_SALE','EXCHANGE']::"DealType"[] where code = 'ir'`,
  );

const ensureClient = async (): Promise<void> => {
  try {
    const probe = await fetch(`${CLIENT}/ir`, { signal: AbortSignal.timeout(2000) });
    if (probe.ok) return;
  } catch {
    // not running yet: start the production build below
  }
  clientProcess = spawn("bun", ["run", "start"], {
    cwd: join(process.cwd(), "../client"),
    stdio: "ignore",
  });
  for (let attempt = 0; attempt < 60; attempt += 1) {
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
    try {
      const probe = await fetch(`${CLIENT}/ir`, { signal: AbortSignal.timeout(2000) });
      if (probe.ok) return;
    } catch {
      // keep waiting
    }
  }
  throw new Error("the client server did not start on :3100");
};

const signIn = async (page: Page, email: string, landing: RegExp): Promise<void> => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(landing);
};

const fetchClient = async (path: string): Promise<string> => {
  const response = await fetch(`${CLIENT}${path}?t=${Date.now()}`);
  expect(response.status).toBe(200);
  return response.text();
};

test.beforeAll(async () => {
  resetAgency();
  resetExchange();
  await ensureClient();
});

test.afterAll(() => {
  resetAgency();
  resetExchange();
  if (clientProcess) clientProcess.kill();
});

test("platform routes are closed to anonymous visitors and agency staff", async ({ page }) => {
  await page.goto("/agencies");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fagencies$/);
  const apiResponse = await page.request.get("/api/session");
  expect(apiResponse.status()).toBe(401);

  // Agency staff are bounced back to their workspace.
  await signIn(page, "nima@daneshvar.example", /\/$/);
  await page.goto("/agencies");
  await expect(page).toHaveURL(/^http:\/\/localhost:3101\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await page.goto("/markets");
  await expect(page).toHaveURL(/^http:\/\/localhost:3101\/$/);
});

test("platform admin signs in to the agencies and markets screens", async ({ page }) => {
  // Platform admin lands on the platform shell instead of the workspace.
  await signIn(page, "platform@datum.example", /\/agencies$/);
  await expect(page.getByRole("heading", { level: 1, name: "Agencies" })).toBeVisible();
  await expect(page.getByText("Registration is invite-only and rate-limited")).toBeVisible();
  // Listing counts are not asserted here: workspace specs create and clean up drafts in
  // parallel, so an office's count can move by one while this test reads the table.
  const daneshvarRow = page.getByRole("row", { name: /Daneshvar Properties/ });
  await expect(daneshvarRow).toContainText("daneshvar-properties");
  await expect(daneshvarRow).toContainText("Tehran · Iran");
  await expect(daneshvarRow).toContainText("Verified");
  await expect(daneshvarRow).toContainText("4");
  const sarvRow = page.getByRole("row", { name: /Sarv Estates/ });
  await expect(sarvRow).toContainText("sarv-estates");
  await expect(sarvRow).toContainText("3");

  await page.getByRole("navigation", { name: "Platform" }).getByRole("link", { name: "Markets" }).click();
  await expect(page).toHaveURL(/\/markets$/);
  await expect(page.getByRole("heading", { level: 1, name: "Markets" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /Iran/ })).toBeVisible();

  // The workspace routes bounce the platform admin to /agencies.
  await page.goto("/");
  await expect(page).toHaveURL(/\/agencies$/);
});

test("suspending an agency clears the verified mark on the client listing and verifying restores it", async ({
  page,
}) => {
  expect(await fetchClient("/ir/property/D-1042")).toContain("Verified agency");

  await signIn(page, "platform@datum.example", /\/agencies$/);
  try {
    const row = page.getByRole("row", { name: /Daneshvar Properties/ });
    await row.getByRole("button", { name: "Suspend" }).click();
    await expect(page.getByRole("row", { name: /Daneshvar Properties/ })).toContainText("Suspended");
    await expect(page.getByRole("row", { name: /Daneshvar Properties/ }).getByRole("button", { name: "Verify" })).toBeVisible();

    const suspendedHtml = await fetchClient("/ir/property/D-1042");
    expect(suspendedHtml).not.toContain("Verified agency");
    expect(await fetchClient("/ir/agency/daneshvar-properties")).toContain("Agency suspended");

    await page.getByRole("row", { name: /Daneshvar Properties/ }).getByRole("button", { name: "Verify" }).click();
    await expect(page.getByRole("row", { name: /Daneshvar Properties/ })).toContainText("Verified");
    const restoredHtml = await fetchClient("/ir/property/D-1042");
    expect(restoredHtml).toContain("Verified agency");
    expect(await fetchClient("/ir/agency/daneshvar-properties")).toContain("Verified");
  } finally {
    resetAgency();
  }
});

test("disabling EXCHANGE on the Iran market removes the chip and hides the exchange listing, re-enabling restores both", async ({
  page,
}) => {
  const before = await fetchClient("/ir/search");
  expect(before).toContain("12 of 12 published listings");
  expect(before).toContain("No. 14, Vanak Circle");
  expect(before.match(/Exchange/g)?.length ?? 0).toBeGreaterThanOrEqual(1);

  await signIn(page, "platform@datum.example", /\/agencies$/);
  await page.goto("/markets");
  const form = page.locator("form", { has: page.getByRole("heading", { name: /Iran/ }) });
  try {
    await form.getByLabel("Exchange", { exact: true }).uncheck();
    await form.getByRole("button", { name: "Save market" }).click();
    await expect(form.getByRole("status")).toHaveText("Market saved.");

    const disabled = await fetchClient("/ir/search");
    expect(disabled).not.toContain("No. 14, Vanak Circle");
    expect(disabled).not.toContain("12 of 12 published listings");
    expect(disabled).toContain("11 of 11 published listings");
    expect(disabled.match(/Exchange/g)?.length ?? 0).toBe(0);

    await form.getByLabel("Exchange", { exact: true }).check();
    await form.getByRole("button", { name: "Save market" }).click();
    await expect(form.getByRole("status")).toHaveText("Market saved.");

    const restored = await fetchClient("/ir/search");
    expect(restored).toContain("12 of 12 published listings");
    expect(restored).toContain("No. 14, Vanak Circle");
    expect(restored.match(/Exchange/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  } finally {
    resetExchange();
  }
});
