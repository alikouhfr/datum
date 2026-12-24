import { expect, test } from "@playwright/test";

test("search filters write the URL, narrow the ledger and clear back to the full set", async ({ page }) => {
  await page.goto("/ir/search");
  await expect(page.getByText("12 of 12 published listings match.")).toBeVisible();

  await page.getByRole("group", { name: "Deal type" }).getByRole("button", { name: "Rent" }).click();
  await expect(page).toHaveURL(/\/ir\/search\?deal=RENT$/);
  await expect(page.getByText("5 of 12 published listings match.")).toBeVisible();
  await expect(page.getByText("No monthly payment").first()).toBeVisible();

  await page.getByLabel("District").selectOption("district-6");
  await expect(page).toHaveURL(/deal=RENT/);
  await expect(page).toHaveURL(/district=district-6/);
  await expect(page.getByText(/of 12 published listings match\./)).toBeVisible();

  await page.getByRole("link", { name: "Clear filters" }).first().click();
  await expect(page).toHaveURL(/\/ir\/search$/);
  await expect(page.getByText("12 of 12 published listings match.")).toBeVisible();
});

test("text, area and sort controls build a canonical URL and apply server-side", async ({ page }) => {
  await page.goto("/ir/search");
  await page.getByLabel("Search text").fill("Gisha");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\?q=Gisha$/);
  await expect(page.getByText("1 of 12 published listings match.")).toBeVisible();

  await page.getByRole("link", { name: "Clear filters" }).first().click();
  await expect(page).toHaveURL(/\/ir\/search$/);
  await page.getByLabel("Sort").selectOption("ppsqm-asc");
  await expect(page).toHaveURL(/\?sort=ppsqm-asc$/);
  // Price per m² ascending leaves rows without a per-m² price (exchange, rent) after priced rows:
  // six sale rows carry "/ m²" at the top, the exchange and five rents fill the last six.
  const rows = page.locator('a[id^="listing-"]');
  await expect(rows).toHaveCount(12);
  await expect(page.locator('a[id^="listing-"]:has-text("/ m²")')).toHaveCount(6);
  await expect(rows.nth(0)).toContainText("/ m²");
  await expect(rows.nth(5)).toContainText("/ m²");
  await expect(rows.nth(6)).not.toContainText("/ m²");
  await expect(rows.nth(11)).not.toContainText("/ m²");
  await expect(page.locator("#listing-D-1050")).not.toContainText("/ m²");
});

test("deep-linked exchange search keeps exchange rules", async ({ page }) => {
  await page.goto("/ir/search?deal=EXCHANGE");
  await expect(page.getByText("1 of 12 published listings match.")).toBeVisible();
  await expect(page.getByRole("link", { name: /No\. 14, Vanak Circle/ })).toBeVisible();
  await expect(page.getByText("2.4 B difference", { exact: true })).toBeVisible();
  await expect(page.getByText("No monthly payment")).toHaveCount(0);
});

test("the search list and map pins stay paired", async ({ page }) => {
  await page.goto("/ir/search");
  await expect(page.locator("[data-map-state]")).toHaveAttribute("data-map-state", /ready|offline/, {
    timeout: 20_000,
  });
  const pins = page.locator("[data-pin]");
  await expect(pins).toHaveCount(12);

  await page.getByRole("link", { name: /No\. 12, Sarv-e Gharbi Alley/ }).hover();
  await expect(page.locator('[data-pin="D-1042"]')).toHaveAttribute("aria-current", "true");

  await page.locator('[data-pin="D-1027"]').click();
  await expect(page.locator("#listing-D-1027")).toHaveAttribute("aria-current", "true");
  await expect(page.locator('[data-pin="D-1027"]')).toHaveAttribute("aria-current", "true");
  await expect(page.locator('[data-pin="D-1042"]')).not.toHaveAttribute("aria-current", "true");
});

test("a listing row opens the property page with the stage slot, model record and location map", async ({ page }) => {
  await page.goto("/ir/search");
  await page.getByRole("link", { name: /No\. 12, Sarv-e Gharbi Alley/ }).click();
  await expect(page).toHaveURL(/\/ir\/property\/D-1042$/);

  await expect(page.getByRole("heading", { level: 1, name: "No. 12, Sarv-e Gharbi Alley" })).toBeVisible();
  await expect(page.getByText("17,800,000,000 Toman").first()).toBeVisible();
  await expect(page.locator("[data-stage-root]")).toBeVisible();
  await expect(page.getByRole("img", { name: "D-1042 exterior render of the building model" })).toBeVisible();
  await expect(page.getByText("sarvgharbi-v3.glb").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Daneshvar Properties" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Daneshvar Properties" })).toHaveAttribute(
    "href",
    "/ir/agency/daneshvar-properties",
  );

  // The previous search route can stay mounted during the transition, so scope to the
  // property page's own map region.
  const propertyMap = page.getByRole("region", {
    name: "Map showing the entrance pin for No. 12, Sarv-e Gharbi Alley",
  });
  await expect(propertyMap).toHaveAttribute("data-map-state", /ready|offline/, { timeout: 20_000 });
  await expect(propertyMap.locator('[data-pin="D-1042"]')).toHaveCount(1);
  await expect(propertyMap.getByRole("img", { name: /Metro Sarv, 7 min walk/ })).toBeVisible();
});

test("the inquiry form validates on the server, saves, and confirms", async ({ page }) => {
  await page.goto("/ir/property/D-1042");
  await expect(page.getByRole("heading", { level: 2, name: /Ask Daneshvar Properties about this listing/ })).toBeVisible();

  await page.getByLabel("Name").fill("Sahar M.");
  await page.getByLabel("Phone").fill("123");
  await page.getByLabel("Message").fill("Is the model cut by floor available for the third storey?");
  await page.getByRole("button", { name: "Send inquiry" }).click();
  await expect(page.getByText("Enter a phone number we can reach.")).toBeVisible();

  await page.getByLabel("Name").fill("Sahar M.");
  await page.getByLabel("Phone").fill("+989120000101");
  await page.getByLabel("Message").fill("Is the model cut by floor available for the third storey?");
  await page.getByRole("button", { name: "Send inquiry" }).click();

  // The property page also has a transient <p role="status"> for the stage loader; the
  // inquiry confirmation is the div status panel inside the inquiry section.
  const confirmation = page.locator("div[role='status']");
  await expect(confirmation).toContainText("Inquiry sent");
  await expect(confirmation).toContainText("Daneshvar Properties has your message about No. 12, Sarv-e Gharbi Alley");
  await expect(confirmation).toContainText("+989120000101");
});

test("the agency page lists its published listings; draft and unknown addresses explain themselves", async ({ page }) => {
  await page.goto("/ir/agency/daneshvar-properties");
  await expect(page.getByRole("heading", { level: 1, name: "Daneshvar Properties" })).toBeVisible();
  await expect(page.getByText("9 listings in Iran")).toBeVisible();
  await expect(page.locator('a[id^="listing-"]')).toHaveCount(9);

  await page.goto("/ir/property/D-1048");
  await expect(page.getByRole("heading", { level: 1, name: "This listing is not available" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);

  await page.goto("/ir/agency/missing-agency");
  await expect(page.getByRole("heading", { level: 1, name: "This agency is not listed in this market" })).toBeVisible();

  // A Türkiye route for an Iranian listing stays unavailable.
  await page.goto("/tr/property/D-1042");
  await expect(page.getByRole("heading", { level: 1, name: "This listing is not available" })).toBeVisible();
});
