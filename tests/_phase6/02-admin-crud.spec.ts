import { expect, test, type Page } from "@playwright/test";
import {
  adminFind,
  attachAdminCookie,
  dhakaToday,
  setupSuite,
  teardownSuite,
  type AdminApi,
} from "./helpers";

let admin: AdminApi;

test.beforeAll(async () => {
  admin = await setupSuite();
});

test.afterAll(async () => {
  await teardownSuite(admin);
});

/** The admin list is paged, so a freshly created row is found by searching. */
async function expectInAdminList(page: Page, team: string): Promise<void> {
  await page.goto("/admin/matches");
  await page.locator("#admin-search").fill(team);
  // The UI filter writes `?q=` (the API uses `search=`); spaces may arrive as
  // either `+` or `%20`, so compare the decoded param instead of the raw URL.
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === team);
  await expect(
    page.getByRole("button", { name: new RegExp(`^Delete ${team}`) })
  ).toBeVisible();
}

test.describe("Admin create / edit / delete through the UI", () => {
  test("football create: validation, pending state, toast, redirect, public reflection", async ({
    page,
  }) => {
    await attachAdminCookie(page, admin);
    await page.goto("/admin/matches/new");

    // Defaults: football selected, no cricket-format field.
    await expect(page.locator("#sport")).toHaveText(/Football/);
    await expect(page.locator("#cricketFormat")).toHaveCount(0);

    // Submitting an empty form surfaces field errors.
    await page.getByRole("button", { name: "Create match" }).click();
    await expect(page.locator("#homeTeam-error")).toContainText("homeTeam is required");
    await expect(page.locator("#awayTeam-error")).toContainText("awayTeam is required");
    await expect(page.locator("#tournament-error")).toContainText(
      "tournament is required"
    );
    await expect(page.locator("#venue-error")).toContainText("venue is required");

    await page.locator("#homeTeam").fill("P6 UI Football");
    await page.locator("#awayTeam").fill("P6 UI Rovers");
    await page.locator("#tournament").fill("ZZ-P6 UI Cup");
    await page.locator("#matchDate").fill(dhakaToday());
    await page.locator("#matchTime").fill("17:45");
    await page.locator("#venue").fill("P6 UI Ground");

    // Hold the Server Action request briefly so the pending UI is observable.
    await page.route("**/admin/matches/new", async (route) => {
      if (route.request().method() === "POST") {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      await route.continue();
    });

    await page.getByRole("button", { name: "Create match" }).click();
    await expect(page.getByRole("button", { name: "Saving…" })).toBeDisabled();

    await expect(page.getByText("Match created", { exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page).toHaveURL(/\/admin\/matches$/);

    const rows = await adminFind(admin.api, "search=P6 UI Football");
    expect(rows).toHaveLength(1);
    expect(rows[0].cricketFormat).toBeUndefined();

    await expectInAdminList(page, "P6 UI Football");

    // Server Action revalidation: the new fixture is on the public schedule.
    await page.goto(
      `/?date=${dhakaToday()}&q=${encodeURIComponent("P6 UI Football")}`
    );
    await expect(
      page.getByRole("article", {
        name: "P6 UI Football versus P6 UI Rovers, ZZ-P6 UI Cup",
      })
    ).toBeVisible();
    await expect(page.getByText("5:45 PM")).toBeVisible();
  });

  test("cricket create: conditional format field, its error, and saved format", async ({
    page,
  }) => {
    await attachAdminCookie(page, admin);
    await page.goto("/admin/matches/new");

    await page.locator("#sport").click();
    await page.getByRole("option", { name: "Cricket", exact: true }).click();
    await expect(page.locator("#cricketFormat")).toBeVisible();

    await page.locator("#homeTeam").fill("P6 UI Cricket");
    await page.locator("#awayTeam").fill("P6 UI Strikers");
    await page.locator("#tournament").fill("ZZ-P6 UI Cup");
    await page.locator("#venue").fill("P6 UI Oval");

    // Cricket format is required while the match is cricket.
    await page.getByRole("button", { name: "Create match" }).click();
    await expect(page.locator("#cricketFormat-error")).toContainText(
      "cricketFormat is required for cricket and must not be set for football"
    );

    await page.locator("#cricketFormat").click();
    await page.getByRole("option", { name: "T20", exact: true }).click();
    await page.getByRole("button", { name: "Create match" }).click();

    await expect(page.getByText("Match created", { exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page).toHaveURL(/\/admin\/matches$/);

    const rows = await adminFind(admin.api, "search=P6 UI Cricket");
    expect(rows).toHaveLength(1);
    expect(rows[0].cricketFormat).toBe("T20");

    await expectInAdminList(page, "P6 UI Cricket");
  });

  test("edit cricket to football removes the cricket format", async ({ page }) => {
    await attachAdminCookie(page, admin);
    const [row] = await adminFind(admin.api, "search=P6 UI Cricket");
    expect(row).toBeTruthy();

    await page.goto(`/admin/matches/${row._id}/edit`);
    await expect(page.locator("#sport")).toHaveText(/Cricket/);
    await expect(page.locator("#cricketFormat")).toHaveText(/T20/);

    await page.locator("#sport").click();
    await page.getByRole("option", { name: "Football", exact: true }).click();
    await expect(page.locator("#cricketFormat")).toHaveCount(0);

    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Match updated", { exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page).toHaveURL(/\/admin\/matches$/);

    const response = await admin.api.get(`/api/admin/matches/${row._id}`);
    expect(response.ok()).toBeTruthy();
    const updated = (await response.json()) as Record<string, unknown>;
    expect(updated.sport).toBe("football");
    expect(updated.cricketFormat).toBeUndefined();
  });

  test("delete: Cancel keeps the match, confirming removes it", async ({ page }) => {
    await attachAdminCookie(page, admin);
    const [row] = await adminFind(admin.api, "search=P6 UI Football");
    expect(row).toBeTruthy();

    await page.goto("/admin/matches");
    await page.locator("#admin-search").fill("P6 UI Football");
    const deleteButton = page.getByRole("button", {
      name: "Delete P6 UI Football vs P6 UI Rovers",
    });
    await expect(deleteButton).toBeVisible();

    await deleteButton.click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Delete this match?");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(deleteButton).toBeVisible();

    await deleteButton.click();
    await page.getByRole("button", { name: "Delete match" }).click();
    await expect(page.getByText("Match deleted", { exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await expect(deleteButton).toHaveCount(0);

    const response = await admin.api.get(`/api/admin/matches/${row._id}`);
    expect(response.status()).toBe(404);
  });
});
