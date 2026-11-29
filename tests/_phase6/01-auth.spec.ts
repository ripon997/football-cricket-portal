import { expect, test } from "@playwright/test";
import { SignJWT } from "jose";
import { loginViaUI, setupSuite, teardownSuite, type AdminApi } from "./helpers";

let admin: AdminApi;

test.beforeAll(async () => {
  admin = await setupSuite();
});

test.afterAll(async () => {
  await teardownSuite(admin);
});

test.describe("Authentication UI", () => {
  test("protected pages redirect to login and remember the target", async ({ page }) => {
    await page.goto("/admin/matches?page=2");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fmatches%3Fpage%3D2/);
    await expect(
      page.getByRole("heading", { name: "Admin sign in" })
    ).toBeVisible();
  });

  test("an expired session cookie is rejected", async ({ page, context }) => {
    const secret = new TextEncoder().encode(process.env.AUTH_SECRET as string);
    const now = Math.floor(Date.now() / 1000);
    const expired = await new SignJWT({
      adminId: "000000000000000000000000",
      email: "expired@example.com",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now - 3600)
      .setExpirationTime(now - 60)
      .sign(secret);

    await context.addCookies([
      {
        name: "admin_session",
        value: expired,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
  });

  test("wrong password shows a generic error, then lockout message on the 6th try", async ({
    page,
  }) => {
    const lockEmail = `zz-p6-lockout-${Date.now()}@example.com`;
    await page.goto("/admin/login");

    const attempt = async (email: string, password: string) => {
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      const response = page.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          res.url().includes("/admin/login") &&
          res.status() < 500
      );
      await page.getByRole("button", { name: "Sign in" }).click();
      await response;
      await expect(
        page.getByRole("button", { name: "Sign in", exact: true })
      ).toBeEnabled();
    };

    // Next.js renders its own route announcer with role="alert", so scope to
    // the form's own alert.
    const alert = page.locator("form").getByRole("alert");

    // Wrong password for the real account must never reveal which part failed.
    await attempt(process.env.ADMIN_EMAIL as string, "definitely-wrong-password");
    await expect(alert).toContainText("Sign-in failed");
    await expect(alert).toContainText("Invalid email or password.");

    for (let index = 1; index <= 5; index += 1) {
      await attempt(lockEmail, "definitely-wrong-password");
    }

    // 6th attempt is inside the lock window.
    await attempt(lockEmail, "definitely-wrong-password");
    await expect(alert).toContainText("Too many attempts");
    await expect(alert).toContainText(
      "Too many failed attempts. Please try again later."
    );
  });

  test("successful login, logout toast, and protected page blocked afterwards", async ({
    page,
  }) => {
    await loginViaUI(page);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    // The toast must survive leaving the admin layout (root-level Toaster).
    await expect(page.getByText("Signed out", { exact: true })).toBeVisible();

    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login/);

    // Back navigation must not restore the protected dashboard.
    await page.goBack();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("login returns to the originally requested admin page", async ({ page }) => {
    await page.goto("/admin/matches?page=2");
    await expect(page).toHaveURL(/\/admin\/login\?next=/);
    await loginViaUI(page);
    await expect(page).toHaveURL(/\/admin\/matches\?page=2$/);
    await expect(
      page
        .getByRole("navigation", { name: "Pagination" })
        .getByText(/^Page 2 of \d+$/)
    ).toBeVisible();
  });
});
