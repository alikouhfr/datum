import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const PHONE = "+98 912 555 0101";
const NORMALIZED = "+989125550101";

const psql = (sql: string): void => {
  const envText = readFileSync(join(process.cwd(), "../../.env"), "utf8");
  const match = /^DATABASE_URL=(.+)$/m.exec(envText);
  if (!match?.[1]) throw new Error("DATABASE_URL missing from .env");
  const url = match[1].trim().replace(/^["']|["']$/g, "");
  const result = spawnSync("psql", [url, "-c", sql], { encoding: "utf8" });
  if (result.status !== 0) console.error(`psql failed: ${result.stderr}`);
};

const cleanupAccount = (): void => {
  psql(`delete from phone_otps where phone = '${NORMALIZED}'`);
  psql(`delete from users where phone = '${NORMALIZED}'`);
};

const latestCode = (): string => {
  const log = readFileSync(join(process.cwd(), "../../.storage/sms-dev.log"), "utf8");
  const lines = log.split("\n").filter((line) => line.includes(` ${NORMALIZED} `));
  const last = lines[lines.length - 1] ?? "";
  const match = /verification code: (\d{6})/.exec(last);
  if (!match?.[1]) throw new Error(`No SMS code logged for ${NORMALIZED}: ${last}`);
  return match[1];
};

const verifyPhone = async (page: import("@playwright/test").Page): Promise<void> => {
  await page.goto("/ir/account");
  await page.locator("#account-phone").fill(PHONE);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page).toHaveURL(/\/ir\/account\?phone=.*&sent=1$/);
  await expect(page.locator("#account-code")).toBeVisible();
  const code = latestCode();
  await page.locator("#account-code").fill(code);
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page).toHaveURL(/\/ir\/account$/);
  await expect(page.getByText("Signed in as Buyer 0101")).toBeVisible();
};

// Only the OTP test touches the account tables; cleaning up in a global beforeEach ran while
// the parallel compare test started and could delete the account mid-verification.
test.beforeEach(({}, testInfo) => {
  if (testInfo.title.startsWith("OTP")) cleanupAccount();
});

test("OTP sign-in merges local saves, survives sign-out and repeats, and saves a search to the account", async ({
  page,
}) => {
  test.setTimeout(90_000);

  // Anonymous: save a listing to localStorage, then sign in with the dev SMS provider.
  await page.goto("/ir/property/D-1042");
  await page.getByRole("button", { name: "Save listing" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.goto("/ir/account");
  await expect(page.getByRole("heading", { level: 1, name: "Your saved listings and searches." })).toBeVisible();
  await expect(page.getByRole("link", { name: "D-1042" })).toBeVisible();

  await verifyPhone(page);
  await expect(page.getByRole("status")).toContainText("Merged 1 saved listing into your account.");
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toBeVisible();

  // Sign out and sign in again: the merged saved listing is still in the account, while the
  // device list was cleared on merge.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Your saved listings and searches." })).toBeVisible();
  await expect(page.locator("#account-phone")).toBeVisible();
  await verifyPhone(page);
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toBeVisible();
  await expect(page.getByRole("link", { name: "D-1042" })).toHaveCount(0);

  // Saved search while signed in appears in the account.
  await page.goto("/ir/search?deal=SALE");
  await page.locator("#saved-search-label").fill("Sale homes");
  await page.getByRole("button", { name: "Save search" }).click();
  await expect(page.getByRole("status")).toContainText("Search saved to your account.");
  await page.goto("/ir/account");
  const searchLink = page.getByRole("link", { name: "Sale homes" });
  await expect(searchLink).toHaveAttribute("href", "/ir/search?deal=SALE");
  await expect(page.getByText("No inquiries from this phone yet.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator("#account-phone")).toBeVisible();
  cleanupAccount();
});

test("compare is URL-driven, shareable without an account and accepts up to four refs", async ({ page }) => {
  await page.goto("/ir/property/D-1042");
  await page.getByRole("button", { name: "Add to compare" }).click();
  await page.goto("/ir/property/D-1044");
  await page.getByRole("button", { name: "Add to compare" }).click();
  await page.getByRole("link", { name: "Compare (2)" }).click();
  await expect(page).toHaveURL(/\/ir\/compare\?refs=D-1042,D-1044$/);
  await expect(page.getByRole("heading", { level: 1, name: "Side by side, up to four." })).toBeVisible();
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Apt 11, Vanak Park Tower" })).toBeVisible();

  // Fresh context: the shared link works without any local state or session.
  const other = await page.context().browser()?.newContext();
  if (!other) throw new Error("browser context missing");
  const sharePage = await other.newPage();
  await sharePage.goto("http://localhost:3100/ir/compare?refs=D-1042,D-1044,D-1035,D-1031");
  await expect(sharePage.locator("article")).toHaveCount(4);
  await expect(sharePage.getByRole("link", { name: "No. 30, Jordan Boulevard" })).toBeVisible();
  await sharePage.goto("http://localhost:3100/ir/compare?refs=D-1042,D-1044,D-1035,D-1031,D-1014");
  await expect(sharePage.getByText("more than four listings")).toBeVisible();
  await expect(sharePage.locator("article")).toHaveCount(0);
  await other.close();
});
