import { expect, test } from "@playwright/test";

const EMAIL = "nima@daneshvar.example";
const PASSWORD = "datum-demo-2025";

test("HTTP auth matrix: 307 pages, 401 APIs, 302 wrong and right passwords, session carries the agency claim", async ({
  request,
}) => {
  const root = await request.get("/", { maxRedirects: 0 });
  expect(root.status()).toBe(307);
  expect(root.headers()["location"]).toContain("/login?callbackUrl=%2F");

  const inventory = await request.get("/inventory", { maxRedirects: 0 });
  expect(inventory.status()).toBe(307);
  expect(inventory.headers()["location"]).toContain("/login?callbackUrl=%2Finventory");

  const api = await request.get("/api/session");
  expect(api.status()).toBe(401);
  expect(await api.json()).toEqual({ error: "unauthenticated" });

  // Auth.js credentials callback: fetch a CSRF token, then post the form-encoded payload.
  const csrf = (await (await request.get("/api/auth/csrf")).json()) as { csrfToken: string };
  const wrong = await request.post("/api/auth/callback/credentials", {
    maxRedirects: 0,
    form: { csrfToken: csrf.csrfToken, email: EMAIL, password: "wrong-password", json: "true" },
  });
  expect(wrong.status()).toBe(302);
  expect(wrong.headers()["location"]).toContain("error=CredentialsSignin");
  const afterWrong = await (await request.get("/api/auth/session")).json();
  expect(JSON.stringify(afterWrong)).not.toContain(EMAIL);

  const csrfAgain = (await (await request.get("/api/auth/csrf")).json()) as { csrfToken: string };
  const right = await request.post("/api/auth/callback/credentials", {
    maxRedirects: 0,
    form: { csrfToken: csrfAgain.csrfToken, email: EMAIL, password: PASSWORD, json: "true" },
  });
  expect(right.status()).toBe(302);
  expect(right.headers()["location"]).not.toContain("error=");

  const session = (await (await request.get("/api/auth/session")).json()) as {
    user?: { email?: string; role?: string; agencyId?: string | null; agencyName?: string | null };
  };
  expect(session.user).toMatchObject({
    email: EMAIL,
    role: "AGENCY_ADMIN",
    agencyName: "Daneshvar Properties",
  });
  expect(session.user?.agencyId).toMatch(/^[0-9a-f-]{36}$/);

  // With the session cookie the page and the API answer 200.
  expect((await request.get("/", { maxRedirects: 0 })).status()).toBe(200);
  const apiAuthed = await request.get("/api/session");
  expect(apiAuthed.status()).toBe(200);
});

test("the real sign-in form shows the server error for a wrong password and lands on the callback page", async ({
  page,
}) => {
  await page.goto("/login?callbackUrl=/inventory");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("main").getByRole("alert")).toHaveText("That email and password do not match an agency account.");
  expect(new URL(page.url()).pathname).toBe("/login");

  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/inventory$/);
  await expect(page.getByRole("heading", { level: 1, name: "Inventory" })).toBeVisible();

  // Sign out from the top bar drops the session and returns to /login.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("an absolute callbackUrl is ignored and a signed-in user is kept off /login", async ({ page }) => {
  await page.goto("/login?callbackUrl=https://evil.example/phish");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/^http:\/\/localhost:3101\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();

  await page.goto("/login");
  await expect(page).toHaveURL(/^http:\/\/localhost:3101\/$/);
});
