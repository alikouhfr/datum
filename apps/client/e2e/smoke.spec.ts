import { expect, test } from "@playwright/test";

test("home answers 200 with the shell header and title", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/Datum/);
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Sheet" })).toBeVisible();
});

test("tokens and Archivo are live", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    return { background: body.backgroundColor, family: body.fontFamily };
  });
  expect(styles.background).toBe("rgb(228, 230, 225)"); // --paper #E4E6E1 through tokens.css
  expect(styles.family).toContain("Archivo");
  expect(await page.evaluate(() => document.fonts.check("16px Archivo"))).toBe(true);
});

test("system sheet renders its sections", async ({ page }) => {
  const response = await page.goto("/style");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "System sheet" })).toBeVisible();
  for (const name of ["Palette", "Typography", "Components", "Icons", "Right to left", "Rules of the system"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
});

test("390 px has no horizontal scroll on home and sheet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/style"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
  }
});
