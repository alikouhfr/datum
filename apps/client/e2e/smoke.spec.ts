import { expect, test } from "@playwright/test";

test("/ resolves to the Iran market home with the seeded inventory", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/ir$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/Datum/);
  await expect(page.getByText("12 published listings in Iran")).toBeVisible();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the listing" })).toBeVisible();
  await expect(page.getByText("No. 12, Sarv-e Gharbi Alley").first()).toBeVisible();
  await expect(page.getByText("2.4 B difference", { exact: true })).toBeVisible();
  await expect(page.getByText("No monthly payment", { exact: true })).toBeVisible();
});

test("tokens and Archivo are live on the market home", async ({ page }) => {
  await page.goto("/ir");
  await page.evaluate(() => document.fonts.ready);
  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    return { background: body.backgroundColor, family: body.fontFamily };
  });
  expect(styles.background).toBe("rgb(228, 230, 225)");
  expect(styles.family).toContain("Archivo");
  expect(await page.evaluate(() => document.fonts.check("16px Archivo"))).toBe(true);
});

test("the market picker switches to Türkiye, formats TRY and remembers the choice", async ({ page }) => {
  await page.goto("/ir");
  await page.getByRole("button", { name: /IR · Toman/ }).click();
  await expect(page.getByRole("listbox", { name: "Market" })).toBeVisible();
  await expect(page.getByRole("option", { name: /Iran/ })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("option", { name: /Türkiye/ }).click();

  await expect(page).toHaveURL(/\/tr$/);
  await expect(page.locator('[data-market="tr"]')).toHaveAttribute("dir", "ltr");
  await expect(page.getByText("1,250,000.00 TRY")).toBeVisible();
  await expect(page.getByText("No published listings in Türkiye yet")).toBeVisible();
  await expect(page.getByText("Turkish", { exact: false })).toHaveCount(0);

  // The remember cookie makes `/` resolve to the chosen market next time.
  await page.goto("/");
  await expect(page).toHaveURL(/\/tr$/);
});

test("the market picker is keyboard operable", async ({ page }) => {
  await page.goto("/ir");
  const trigger = page.getByRole("button", { name: /IR · Toman/ });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox", { name: "Market" })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tr$/);

  await page.goto("/ir");
  await page.getByRole("button", { name: /IR · Toman/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox", { name: "Market" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox", { name: "Market" })).toBeHidden();
});

test("the mobile menu carries the market picker", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ir");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: /IR · Toman/ }).click();
  await page.getByRole("option", { name: /Türkiye/ }).click();
  await expect(page).toHaveURL(/\/tr$/);
  await expect(page.getByText("No published listings in Türkiye yet")).toBeVisible();
});

test("an unknown market code shows the not-found page", async ({ page }) => {
  // Cache Components streams the shell first, so the status is fixed at 200 before the
  // request-time market lookup; Next marks the streamed page noindex. See docs/QA.md.
  const response = await page.goto("/xx");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "This page does not exist" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("system sheet still renders its sections", async ({ page }) => {
  const response = await page.goto("/style");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "System sheet" })).toBeVisible();
  for (const name of ["Palette", "Typography", "Components", "Icons", "Right to left", "Rules of the system"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
});

test("390 px has no horizontal scroll across the market routes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/ir",
    "/ir/search",
    "/ir/search?deal=RENT",
    "/ir/property/D-1042",
    "/ir/property/D-1050",
    "/ir/agency/daneshvar-properties",
    "/tr",
    "/tr/search",
    "/style",
  ]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
  }
});
