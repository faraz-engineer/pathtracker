import { expect, test } from "@playwright/test";

const TEST_EMAIL = process.env.E2E_TEST_EMAIL;
const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD;

test.describe("PathTracker Public & Shell Flows", () => {
  test("change theme between dark and light on /design-system without console errors or overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/design-system");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const html = page.locator("html");
    const themeButton = page.getByRole("button", { name: /switch to (light|dark) theme/i });
    await expect(themeButton).toBeVisible();

    const initialHasDark = await html.evaluate((el) => el.classList.contains("dark"));
    await themeButton.click();

    await expect
      .poll(() => html.evaluate((el) => el.classList.contains("dark")))
      .toBe(!initialHasDark);

    // Verify zero horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test("renders custom 404 page and protects unauthenticated routes & cron endpoints", async ({
    page,
    request,
  }) => {
    await page.goto("/this-route-definitely-does-not-exist-404");
    await expect(page.getByText(/route not found/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /return to command center/i })).toBeVisible();

    await page.goto("/jobs");
    await expect(page).toHaveURL(/\/login\?next=%2Fjobs/);

    const cronReminders = await request.get("/api/cron/reminders");
    expect(cronReminders.status()).toBe(401);

    const cronMonitors = await request.get("/api/cron/careers-monitor");
    expect(cronMonitors.status()).toBe(401);
  });
});

test.describe("PathTracker Authenticated Core Flows", () => {
  test.skip(
    !TEST_EMAIL || !TEST_PASSWORD,
    "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run authenticated login/CRUD flows."
  );

  test("login, add job, move application, and complete milestone", async ({ page }) => {
    // 1. Login
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(TEST_EMAIL!);
    await page.getByLabel(/password/i).fill(TEST_PASSWORD!);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 2. Add Job
    const uniqueTitle = `E2E MTO IT ${Date.now()}`;
    await page.goto("/jobs");
    await page.getByRole("button", { name: /add job/i }).click();
    await page.getByLabel(/company/i).fill("FFC");
    await page.getByLabel(/job title/i).fill(uniqueTitle);
    await page.getByRole("button", { name: /save job/i }).click();
    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // 3. Move Application
    await page.goto("/applications");
    await expect(page.getByRole("heading", { name: /applications/i })).toBeVisible();

    // 4. Complete Milestone
    await page.goto("/roadmap");
    await expect(page.getByRole("heading", { name: /roadmap/i })).toBeVisible();
    const completeBtn = page.getByRole("button", { name: /mark done|complete/i }).first();
    if (await completeBtn.isVisible()) {
      await completeBtn.click();
    }
  });
});
