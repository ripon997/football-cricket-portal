import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  addDays,
  adminTotal,
  attachAdminCookie,
  dhakaToday,
  SEED_DATES,
  setupSuite,
  teardownSuite,
  type AdminApi,
} from "./helpers";

let admin: AdminApi;

const SCREENSHOT_DIR = path.join(process.cwd(), "tests", "_phase6", "screenshots");

test.beforeAll(async () => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  admin = await setupSuite();
});

test.afterAll(async () => {
  await teardownSuite(admin);
});

/* ------------------------------------------------------------------------- *
 * Admin search, filters and pagination.
 * ------------------------------------------------------------------------- */

test.describe("Admin filters and pagination", () => {
  test("search, sport, date, pagination, empty state and clear", async ({ page }) => {
    await attachAdminCookie(page, admin);
    const total = await adminTotal(admin.api);

    await page.goto("/admin/matches");
    await expect(
      page.getByText(`${total} fixtures in total`)
    ).toBeVisible();
    await expect(page.getByText("Page 1 of 2")).toBeVisible();

    // Debounced search.
    await page.locator("#admin-search").fill("Owl");
    await expect(page).toHaveURL(/q=Owl/);
    await expect(page.getByText("ZZ-P6 Night Owl", { exact: true })).toBeVisible();
    await expect(
      page.getByText("1 fixture matching your filters")
    ).toBeVisible();

    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page).toHaveURL(/\/admin\/matches$/);
    await expect(page.getByText("Page 1 of 2")).toBeVisible();

    // Sport filter.
    await page.locator("#admin-sport").click();
    await page.getByRole("option", { name: "Cricket", exact: true }).click();
    await expect(page).toHaveURL(/sport=cricket/);
    const cricketTotal = await adminTotal(admin.api, "sport=cricket");
    await expect(
      page.getByText(`${cricketTotal} fixtures matching your filters`)
    ).toBeVisible();
    const sports = await page
      .locator("tbody tr td:first-child")
      .allInnerTexts();
    expect(sports.length).toBeGreaterThan(0);
    for (const sport of sports) expect(sport.toLowerCase()).toContain("cricket");

    // Date filter combined with sport.
    await page.locator("#admin-date").fill(dhakaToday());
    await expect(page).toHaveURL(/date=/);
    const combined = await adminTotal(
      admin.api,
      `sport=cricket&date=${dhakaToday()}`
    );
    await expect(
      page.getByText(`${combined} fixtures matching your filters`)
    ).toBeVisible();

    await page.getByRole("button", { name: "Clear date filter" }).click();
    await expect(page).toHaveURL(/sport=cricket/);

    // Clear everything.
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/admin\/matches$/);

    // Pagination both ways.
    await page.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    await page.getByRole("link", { name: "Previous page" }).click();
    await expect(page).toHaveURL(/\/admin\/matches$/);
    await expect(page.getByText("Page 1 of 2")).toBeVisible();

    // Empty state.
    await page.locator("#admin-search").fill("zz-no-such-team");
    await expect(
      page.getByRole("heading", { name: "No matches match your filters" })
    ).toBeVisible();
    await page
      .locator("main")
      .getByRole("button", { name: "Clear filters" })
      .click();
    await expect(page).toHaveURL(/\/admin\/matches$/);
    await expect(page.getByText("Page 1 of 2")).toBeVisible();
  });
});

/* ------------------------------------------------------------------------- *
 * Responsive checks + screenshots.
 * ------------------------------------------------------------------------- */

test.describe("Responsive layouts", () => {
  for (const viewport of [
    { width: 360, height: 740 },
    { width: 768, height: 900 },
    { width: 1280, height: 900 },
  ]) {
    test(`public schedule at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: /fixtures, day by day/i })
      ).toBeVisible();

      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        viewport: window.innerWidth,
      }));
      expect(overflow.doc).toBeLessThanOrEqual(overflow.viewport + 1);
      expect(overflow.body).toBeLessThanOrEqual(overflow.viewport + 1);

      const card = page.locator("main article").first();
      await expect(card).toBeVisible();
      const box = await card.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `public-${viewport.width}.png`),
        fullPage: true,
      });
    });

    test(`admin matches at ${viewport.width}px`, async ({ page }) => {
      await attachAdminCookie(page, admin);
      await page.setViewportSize(viewport);
      await page.goto("/admin/matches");
      await expect(
        page.getByRole("heading", { name: "Manage Matches" })
      ).toBeVisible();

      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        viewport: window.innerWidth,
      }));
      expect(overflow.doc).toBeLessThanOrEqual(overflow.viewport + 1);

      if (viewport.width < 1024) {
        await expect(
          page.getByRole("button", { name: "Open admin menu" })
        ).toBeVisible();
        await page.getByRole("button", { name: "Open admin menu" }).click();
        const sheet = page.getByRole("dialog");
        await expect(sheet).toBeVisible();
        await expect(
          sheet.getByRole("link", { name: "Dashboard" })
        ).toBeVisible();
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `admin-drawer-${viewport.width}.png`),
        });
        await sheet.getByRole("link", { name: "Dashboard" }).click();
        await expect(page).toHaveURL(/\/admin\/dashboard/);
        await expect(sheet).toBeHidden();
      } else {
        await expect(
          page.getByRole("complementary").getByText("Matchday Dhaka")
        ).toBeVisible();
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `admin-list-${viewport.width}.png`),
        fullPage: true,
      });
    });
  }

  test("admin create form at 360px stays usable", async ({ page }) => {
    await attachAdminCookie(page, admin);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/admin/matches/new");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await expect(page.locator("#sport")).toBeVisible();
    await page.locator("#cricketFormat").count();
    const homeBox = await page.locator("#homeTeam").boundingBox();
    expect(homeBox).not.toBeNull();
    expect(homeBox!.x).toBeGreaterThanOrEqual(0);
    expect(homeBox!.x + homeBox!.width).toBeLessThanOrEqual(361);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "admin-form-360.png"),
      fullPage: true,
    });
  });
});

/* ------------------------------------------------------------------------- *
 * Basic accessibility.
 * ------------------------------------------------------------------------- */

test.describe("Accessibility basics", () => {
  test("labels, aria-current, keyboard focus and skip link", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByLabel("Team search")).toBeVisible();
    await expect(page.getByLabel("Tournament")).toBeVisible();
    await expect(page.getByLabel("From")).toBeVisible();
    // "To" also matches the "Tournament" combobox without exact matching.
    await expect(page.getByLabel("To", { exact: true })).toBeVisible();
    await expect(page.getByRole("group", { name: "Filter by sport" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Today", exact: true })
    ).toHaveAttribute("aria-current", "date");

    // First Tab reaches the visible-on-focus skip link.
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeVisible();
    await page.keyboard.press("Tab");
    const focus = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement;
      return {
        tag: element.tagName,
        boxShadow: getComputedStyle(element).boxShadow,
      };
    });
    expect(["A", "BUTTON"]).toContain(focus.tag);
    expect(focus.boxShadow).not.toBe("none");
  });

  test("reduced motion disables reveal animation and smooth scrolling", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    // The schedule is partially prerendered and streamed in, so wait for a card.
    await expect(page.locator("main article").first()).toBeVisible();
    const styles = await page.evaluate(() => {
      const card = document.querySelector("main article") as HTMLElement;
      return {
        animationName: getComputedStyle(card).animationName,
        scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      };
    });
    expect(styles.animationName).toBe("none");
    expect(styles.scrollBehavior).not.toBe("smooth");
  });

  test("design-token contrast passes WCAG AA", async ({ page }) => {
    await page.goto("/");
    const ratios = await page.evaluate(() => {
      const parse = (value: string) => {
        const hex = value.trim().replace("#", "");
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
        ];
      };
      const luminance = (rgb: number[]) => {
        const channels = rgb.map((channel) => {
          const value = channel / 255;
          return value <= 0.03928
            ? value / 12.92
            : Math.pow((value + 0.055) / 1.055, 2.4);
        });
        return (
          0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
        );
      };
      const ratio = (a: number[], b: number[]) => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (light + 0.05) / (dark + 0.05);
      };
      const root = getComputedStyle(document.documentElement);
      const background = parse(root.getPropertyValue("--background"));
      const card = parse(root.getPropertyValue("--card"));
      return {
        foregroundOnBackground: ratio(
          parse(root.getPropertyValue("--foreground")),
          background
        ),
        mutedOnBackground: ratio(
          parse(root.getPropertyValue("--muted-foreground")),
          background
        ),
        mutedOnCard: ratio(parse(root.getPropertyValue("--muted-foreground")), card),
        primaryOnBackground: ratio(
          parse(root.getPropertyValue("--primary")),
          background
        ),
        destructiveOnBackground: ratio(
          parse(root.getPropertyValue("--destructive")),
          background
        ),
      };
    });

    expect(ratios.foregroundOnBackground).toBeGreaterThanOrEqual(7);
    expect(ratios.mutedOnBackground).toBeGreaterThanOrEqual(4.5);
    expect(ratios.mutedOnCard).toBeGreaterThanOrEqual(4.5);
    expect(ratios.primaryOnBackground).toBeGreaterThanOrEqual(4.5);
    expect(ratios.destructiveOnBackground).toBeGreaterThanOrEqual(4.5);
  });

  test("delete dialog traps focus and closes with Escape", async ({ page }) => {
    await attachAdminCookie(page, admin);
    // The admin list is paged; find the row through the search filter.
    await page.goto("/admin/matches?q=Owl");
    await page
      .getByRole("button", { name: /^Delete ZZ-P6 Night Owl/ })
      .click();

    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-labelledby");
    await expect(dialog).toHaveAttribute("aria-describedby");

    for (let index = 0; index < 8; index += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => {
        const active = document.activeElement;
        return Boolean(
          active?.closest('[role="alertdialog"]') ||
            active?.closest('[data-radix-focus-guard]')
        );
      });
      expect(inside).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: /^Delete ZZ-P6 Night Owl/ })
    ).toBeVisible();
  });
});

/* ------------------------------------------------------------------------- *
 * Asia/Dhaka correctness with a browser in a western timezone.
 * ------------------------------------------------------------------------- */

test.describe("Dhaka dates with a US browser timezone", () => {
  test.use({ timezoneId: "America/New_York" });

  test("today, 23:30 and 00:15 respect Asia/Dhaka, not browser local time", async ({
    page,
  }) => {
    const today = SEED_DATES.today;
    const tomorrow = addDays(today, 1);

    await page.goto("/");
    const browserOffset = await page.evaluate(() => new Date().getTimezoneOffset());
    expect([240, 300]).toContain(browserOffset); // New York, EDT or EST

    await expect(
      page.getByRole("button", { name: "Today", exact: true })
    ).toHaveAttribute("aria-current", "date");
    const trigger = page.getByRole("button", { name: /Choose date, currently/ });
    await expect(trigger).toHaveAttribute(
      "aria-label",
      new RegExp(formatDateLabel(today))
    );

    // 23:30 today is still today.
    await page.goto(`/?date=${today}&q=ZZ-P6%20Night%20Owl`);
    await expect(
      page.getByRole("article", { name: /ZZ-P6 Night Owl versus ZZ-P6 Midnight XI/ })
    ).toBeVisible();
    await expect(page.getByText("11:30 PM")).toBeVisible();
    await expect(page.getByText("ZZ-P6 Early Bird", { exact: true })).toHaveCount(0);

    // 00:15 tomorrow belongs to tomorrow, not today.
    await page.goto(`/?date=${tomorrow}&q=ZZ-P6%20Early%20Bird`);
    await expect(
      page.getByRole("article", { name: /ZZ-P6 Early Bird versus ZZ-P6 Dawn XI/ })
    ).toBeVisible();
    await expect(page.getByText("12:15 AM")).toBeVisible();
  });
});

function formatDateLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const weekday = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ][new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${weekday}, ${day} ${months[month - 1]} ${year}`;
}
