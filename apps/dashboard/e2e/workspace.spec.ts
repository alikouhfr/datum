import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const PASSWORD = "datum-demo-2025";

const signIn = async (page: Page, email: string): Promise<void> => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
};

// The create-and-publish flow writes a real listing so the exit check proves the full
// path; this removes it again (cascade drops media, model, inquiries).
const cleanupListing = (ref: string): void => {
  const envText = readFileSync(join(process.cwd(), "../../.env"), "utf8");
  const match = /^DATABASE_URL=(.+)$/m.exec(envText);
  if (!match?.[1]) throw new Error("DATABASE_URL missing from .env");
  // .env values can be quoted; dotenv strips the quotes, psql needs the bare URL.
  const url = match[1].trim().replace(/^["']|["']$/g, "");
  const result = spawnSync("psql", [url, "-c", `delete from properties where ref = '${ref}'`], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    console.error(`cleanup ${ref} failed: ${result.stderr}`);
  }
  rmSync(join(process.cwd(), "../../.storage/media", ref), { recursive: true, force: true });
  rmSync(join(process.cwd(), "../../.storage/models", ref), { recursive: true, force: true });
  rmSync(join(process.cwd(), "../../.storage/uploads", ref), { recursive: true, force: true });
};

test("overview shows live figures, needs-attention items and the model queue for the agency", async ({ page }) => {
  await signIn(page, "nima@daneshvar.example");
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();

  await expect(page.getByText("Live listings").first()).toBeVisible();
  await expect(page.getByText("Model coverage").first()).toBeVisible();
  await expect(page.getByText("Views, 7 days").first()).toBeVisible();
  await expect(page.getByText("Open inquiries").first()).toBeVisible();

  const attention = page.getByRole("region", { name: "Needs attention" }).or(
    page.locator("section", { has: page.getByRole("heading", { name: "Needs attention" }) }),
  );
  await expect(attention.getByRole("link", { name: "Open" }).first()).toBeVisible();
  await expect(attention).toContainText(/No photos uploaded|Entrance pin missing|Pricing incomplete/);

  const queue = page.locator("section", { has: page.getByRole("heading", { name: "Model queue" }) });
  await expect(queue).toContainText("D-1046");
  await expect(queue).toContainText("Processing");
  await expect(page.getByText("Inventory by district")).toBeVisible();
});

test("inventory lists the agency's listings, filters through the URL and clears", async ({ page }) => {
  await signIn(page, "nima@daneshvar.example");
  await page.goto("/inventory");
  await expect(page.getByRole("heading", { level: 1, name: "Inventory" })).toBeVisible();
  await expect(page.getByText(/Showing 11 of 11/)).toBeVisible();
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toBeVisible();
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toHaveAttribute("href", "/listings/D-1042");
  await expect(page.getByRole("row", { name: /D-1048/ })).toContainText("Draft");

  await page.getByLabel("Search").fill("Sarv-e Gharbi");
  await page.getByLabel("Deal").selectOption("SALE");
  await page.getByLabel("District").selectOption("district-2");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/q=Sarv-e/);
  await expect(page).toHaveURL(/deal=SALE/);
  await expect(page).toHaveURL(/district=district-2/);
  await expect(page.getByText(/Showing 1 of/)).toBeVisible();
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toBeVisible();

  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/inventory$/);
  await expect(page.getByText(/Showing 11 of 11/)).toBeVisible();
});

test("the agency scope isolates listings: Sarv Estates sees only its 3 and gets not-found on a Daneshvar draft", async ({
  page,
}) => {
  await signIn(page, "roya@sarvestates.example");
  await page.goto("/inventory");
  await expect(page.getByText(/Showing 3 of 3/)).toBeVisible();
  await expect(page.getByRole("link", { name: "No. 9, Punak 5th Square" })).toBeVisible();
  await expect(page.getByRole("link", { name: "No. 12, Sarv-e Gharbi Alley" })).toHaveCount(0);
  await expect(page.getByRole("row", { name: /D-1022/ })).toContainText("Failed");

  const response = await page.goto("/listings/D-1048");
  // With Cache Components the shell can stream before the request-time lookup, so the
  // not-found body may come back as a soft 404 (200 + noindex); the UI must still refuse.
  expect([200, 404]).toContain(response?.status() ?? 0);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("not in your agency");
  await expect(page.getByText("No. 21")).toHaveCount(0);
});

test("create → edit steps → exchange validation → rent with full deposit → photo → publish", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "nima@daneshvar.example");

  // Create the draft from the inventory's New listing form.
  await page.goto("/inventory");
  await page.getByRole("link", { name: "New listing" }).click();
  await expect(page).toHaveURL(/\/listings\/new$/);
  await page.locator("#new-streetAddress").fill("No. 33, Phase Five Lane");
  await page.locator("#new-neighborhood").fill("Saadat Abad");
  await page.locator("#new-districtId").selectOption({ label: "District 2" });
  await page.locator("#new-dealType").selectOption("RENT");
  await page.locator("#new-areaM2").fill("110");
  await page.locator("#new-bedrooms").fill("2");
  await page.locator("#new-bathrooms").fill("1");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/listings\/D-\d{4}\?step=basics&saved=1/);
  const ref = /\/listings\/(D-\d{4})/.exec(page.url())?.[1] ?? "";
  expect(ref).toMatch(/^D-\d{4}$/);

  try {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("No. 33, Phase Five Lane");

    // Location: type the coordinates (the map picker writes the same inputs).
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Location" }).click();
    await page.locator("#loc-latitude").fill("35.7685");
    await page.locator("#loc-longitude").fill("51.3742");
    await page.locator("#loc-metroName").fill("Sarv");
    await page.locator("#loc-metroWalkMin").fill("8");
    await page.getByRole("button", { name: "Save location" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Step saved.");

    // Specs
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Specs" }).click();
    await page.locator("#specs-floor").fill("2");
    await page.locator("#specs-floorsTotal").fill("5");
    await page.locator("#specs-builtYear").fill("2020");
    await page.locator("#specs-parking").fill("1");
    await page.locator("#specs-storage").fill("1");
    await page.locator("#specs-facing").selectOption("South");
    await page.getByRole("button", { name: "Save specs" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Step saved.");

    // Exchange pricing rules: an empty terms box is rejected by the schema.
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Basics" }).click();
    await page.locator("#basics-dealType").selectOption("EXCHANGE");
    await page.getByRole("button", { name: "Save basics" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Step saved.");
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Pricing" }).click();
    await expect(page.locator("#pricing-exchangeNote")).toBeVisible();
    await page.getByRole("button", { name: "Save pricing" }).click();
    await expect(page.getByRole("region", { name: "Editor step" }).getByRole("alert").first()).toContainText(
      "Describe what the owner will accept in exchange.",
    );
    await page.locator("#pricing-exchangeNote").fill("Swap for a two-bedroom unit in Vanak");
    await page.locator("#pricing-priceAmount").fill("2,400,000,000");
    await page.getByRole("button", { name: "Save pricing" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Step saved.");

    // Back to rent with a full deposit (no monthly payment).
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Basics" }).click();
    await page.locator("#basics-dealType").selectOption("RENT");
    await page.getByRole("button", { name: "Save basics" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Step saved.");
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Pricing" }).click();
    await page.locator("#pricing-depositAmount").fill("500,000,000");
    await page.locator("#pricing-rentAmount").fill("");
    await page.locator("#pricing-serviceChargeAmount").fill("1,200,000");
    await page.getByRole("button", { name: "Save pricing" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Step saved.");

    // Media: upload a small PNG through the storage adapter; it shows up signed.
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Media" }).click();
    await page.locator("#media-alt").fill("Front facade");
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lZ0hRwAAAABJRU5ErkJggg==",
      "base64",
    );
    await page.locator("#media-file").setInputFiles({ name: "front.png", mimeType: "image/png", buffer: png });
    await page.getByRole("button", { name: "Upload file" }).click();
    await expect(page.getByRole("status").first()).toContainText("Media updated.");
    const thumb = page.getByRole("img", { name: "Front facade" });
    await expect(thumb).toBeVisible();
    await expect.poll(() => thumb.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    // Publish: all five checks pass, the button publishes and the status flips.
    await page.getByRole("navigation", { name: "Listing editor steps" }).getByRole("link", { name: "Publish" }).click();
    await expect(page.getByRole("region", { name: "Editor step" }).getByText("Blocked")).toHaveCount(0);
    await page.getByRole("button", { name: "Publish listing" }).click();
    await expect(page.getByRole("status").first()).toContainText("The listing is live");
    await expect(page.getByText("Live").first()).toBeVisible();

    await page.goto(`/listings/${ref}?step=publish`);
    await expect(page.getByRole("status").first()).toContainText("Published");
    await expect(page.getByRole("link", { name: "Open the public page" })).toBeVisible();
  } finally {
    cleanupListing(ref);
  }
});

test("3D model step: a broken GLB fails with its reason and checks, a replacement becomes READY with history, labels and settings edit, and remove clears it", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await signIn(page, "nima@daneshvar.example");

  await page.goto("/inventory");
  await page.getByRole("link", { name: "New listing" }).click();
  await page.locator("#new-streetAddress").fill("No. 44, Phase Six Lane");
  await page.locator("#new-neighborhood").fill("Saadat Abad");
  await page.locator("#new-districtId").selectOption({ label: "District 2" });
  await page.locator("#new-dealType").selectOption("SALE");
  await page.locator("#new-areaM2").fill("120");
  await page.locator("#new-bedrooms").fill("2");
  await page.locator("#new-bathrooms").fill("1");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/listings\/D-\d{4}\?step=basics&saved=1/);
  const ref = /\/listings\/(D-\d{4})/.exec(page.url())?.[1] ?? "";
  expect(ref).toMatch(/^D-\d{4}$/);

  try {
    const stepNav = page.getByRole("navigation", { name: "Listing editor steps" });
    await stepNav.getByRole("link", { name: "3D model" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "3D model" })).toBeVisible();
    await expect(page.getByText("No 3D model is on this listing.")).toBeVisible();

    await page.locator("#model-file").setInputFiles(resolve(process.cwd(), "../../fixtures/broken-over-budget.glb"));
    await page.getByRole("button", { name: "Upload GLB" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Model updated.", { timeout: 90_000 });
    await expect(page.getByRole("alert").first()).toContainText(
      "Triangles 125,226 exceed the 120,000 limit. Decimate to 120,000 triangles or fewer and export again.",
    );
    const editor = page.getByRole("region", { name: "Editor step" });
    await expect(editor.getByText("Failed").first()).toBeVisible();
    await expect(editor.getByRole("listitem").filter({ hasText: "Geometry inside the triangle budget" })).toContainText("Blocked");
    await expect(editor.getByText("No poster")).toBeVisible();

    await page.locator("#model-file").setInputFiles(resolve(process.cwd(), "../../fixtures/models/tehranpars-4-v1.glb"));
    await page.getByRole("button", { name: "Replace model" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Model updated.", { timeout: 90_000 });
    await expect(editor.getByRole("alert")).toHaveCount(0);
    await expect(editor.getByText("Ready").first()).toBeVisible();
    await expect(editor.getByRole("listitem").filter({ hasText: "Preview and three stills rendered" })).toContainText("Done");
    const poster = page.getByRole("img", { name: /Poster render/ });
    await expect(poster).toBeVisible();
    await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole("img", { name: /still of/ })).toHaveCount(3);

    await page.locator("#label-1").fill("Ground · lobby");
    await Promise.all([
      page.waitForResponse((response) => response.request().method() === "POST" && response.status() < 400),
      page.getByRole("button", { name: "Save labels" }).click(),
    ]);
    await page.reload();
    await expect(page.getByRole("status").first()).toHaveText("Model updated.");
    await expect(page.locator("#label-1")).toHaveValue("Ground · lobby");

    await page.locator("#model-defaultPreset").selectOption("plan");
    await page.locator("#model-fallbackRule").selectOption("HIDE");
    await Promise.all([
      page.waitForResponse((response) => response.request().method() === "POST" && response.status() < 400),
      page.getByRole("button", { name: "Save model settings" }).click(),
    ]);
    await page.reload();
    await expect(page.locator("#model-defaultPreset")).toHaveValue("plan");
    await expect(page.locator("#model-fallbackRule")).toHaveValue("HIDE");

    const history = page
      .locator("section", { has: page.getByRole("heading", { level: 3, name: "Revision history" }) })
      .last();
    await expect(history).toContainText("r1");
    await expect(history).toContainText("replaced");
    await expect(history).toContainText("Failed");
    await expect(history).toContainText("current");

    await page.getByRole("button", { name: "Remove model" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Model removed from this listing.");
    await expect(page.getByText("No 3D model is on this listing.")).toBeVisible();
  } finally {
    cleanupListing(ref);
  }
});

test("seed 3D model states: the processing queue row shows its status and a refresh link", async ({ page }) => {
  await signIn(page, "nima@daneshvar.example");
  await page.goto("/listings/D-1046?step=model");
  const editor = page.getByRole("region", { name: "Editor step" });
  await expect(editor.getByText("Processing").first()).toBeVisible();
  await expect(editor.getByRole("status")).toContainText("The pipeline is still running for this file.");
  await expect(editor.getByRole("link", { name: "Refresh status" })).toHaveAttribute("href", "/listings/D-1046?step=model");
});

const psqlValue = (sql: string): string => {
  const envText = readFileSync(join(process.cwd(), "../../.env"), "utf8");
  const match = /^DATABASE_URL=(.+)$/m.exec(envText);
  if (!match?.[1]) throw new Error("DATABASE_URL missing from .env");
  const url = match[1].trim().replace(/^["']|["']$/g, "");
  const result = spawnSync("psql", [url, "-tAc", sql], { encoding: "utf8" });
  return result.stdout.trim();
};

const saharInquiryId = (): string =>
  psqlValue(
    `select i.id from inquiries i join properties p on p.id = i."propertyId" where i.name = 'Sahar M.' and p.ref = 'D-1042' order by i."createdAt" asc limit 1`,
  );

test("inquiry inbox: agency scope, status filter, detail with reply note and status actions", async ({ page }) => {
  test.setTimeout(60_000);
  const inquiryId = saharInquiryId();
  expect(inquiryId).toMatch(/^[0-9a-f-]{36}$/);
  await signIn(page, "nima@daneshvar.example");
  try {
    await page.goto("/inquiries");
    await expect(page.getByRole("heading", { level: 1, name: "Inquiries" })).toBeVisible();
    // The client e2e runs earlier and submits the fixture's Sahar M. inquiry again, so the
    // seeded row can appear alongside a newer copy — assertions use .first().
    await expect(page.getByText("Sahar M.").first()).toBeVisible();
    await expect(page.getByText("Reza T.")).toBeVisible();
    await expect(page.getByText("Mahsa K.")).toHaveCount(0);

    await page.getByRole("navigation", { name: "Inquiry status" }).getByRole("link", { name: /^New/ }).click();
    await expect(page).toHaveURL(/\/inquiries\?status=NEW$/);
    await expect(page.getByText("Sahar M.").first()).toBeVisible();
    await expect(page.getByText("Reza T.")).toHaveCount(0);

    await page.goto(`/inquiries/${inquiryId}`);
    await expect(page.getByRole("heading", { level: 1, name: "Sahar M." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Message" })).toBeVisible();

    await page.locator("#replyNote").fill("Called, viewing Saturday.");
    await page.getByRole("button", { name: "Send reply note" }).click();
    await expect(page.getByRole("status").first()).toContainText("Reply note saved.");
    await expect(page.getByText("Called, viewing Saturday.").first()).toBeVisible();
    await expect(page.locator("main").getByText("Replied").first()).toBeVisible();

    await page.getByRole("button", { name: "Mark closed" }).click();
    await expect(page).toHaveURL(new RegExp(`/inquiries/${inquiryId}$`));
    await expect(page.locator("main").getByText("Closed").first()).toBeVisible();
    await expect(page.getByText("Called, viewing Saturday.").first()).toBeVisible();
  } finally {
    psqlValue(
      `update inquiries set status = 'NEW', "replyNote" = null, "repliedAt" = null where id = '${inquiryId}'`,
    );
  }
});

test("inquiry inbox is agency scoped: Sarv sees its own and Daneshvar's inquiry id is refused", async ({ page }) => {
  const inquiryId = saharInquiryId();
  await signIn(page, "roya@sarvestates.example");
  await page.goto("/inquiries");
  await expect(page.getByText("Mahsa K.")).toBeVisible();
  await expect(page.getByText("Sahar M.")).toHaveCount(0);
  await page.goto(`/inquiries/${inquiryId}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("not in your agency");
  await expect(page.getByText("Sahar M.")).toHaveCount(0);
});
