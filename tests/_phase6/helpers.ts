import {
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

export const BASE_URL = "http://localhost:3100";
const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;

if (!EMAIL || !PASSWORD) {
  throw new Error("ADMIN_EMAIL / ADMIN_PASSWORD are not set in .env.local");
}

export const MONTHS_SHORT = [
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

const WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function dhakaToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day, 12) + days * 86_400_000);
  return shifted.toISOString().slice(0, 10);
}

export function formatDateShort(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

export function formatDateLong(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const weekday = WEEKDAYS_LONG[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

export interface AdminApi {
  api: APIRequestContext;
  cookie: {
    name: string;
    value: string;
    domain: string;
    path: string;
    expires: number;
    httpOnly: boolean;
    secure: boolean;
    sameSite: "Strict" | "Lax" | "None";
  };
}

/** Log in once through the JSON API and reuse that session cookie for setup. */
export async function createAdminApi(): Promise<AdminApi> {
  const api = await playwrightRequest.newContext({ baseURL: BASE_URL });
  const response = await api.post("/api/auth/login", {
    data: { email: EMAIL, password: PASSWORD },
  });
  if (!response.ok()) {
    throw new Error(`Admin API login failed with status ${response.status()}`);
  }
  const state = await api.storageState();
  const cookie = state.cookies.find((entry) => entry.name === "admin_session");
  if (!cookie) throw new Error("Admin session cookie was not set");
  return { api, cookie };
}

export async function attachAdminCookie(page: Page, admin: AdminApi): Promise<void> {
  await page.context().addCookies([admin.cookie]);
}

export async function loginViaUI(page: Page): Promise<void> {
  // Stay on the current page when it is already the login form, so a `?next=`
  // redirect target is preserved; otherwise open the plain login page.
  if (!new URL(page.url()).pathname.endsWith("/admin/login")) {
    await page.goto("/admin/login");
  }
  await page.getByLabel("Email", { exact: true }).fill(EMAIL as string);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD as string);
  await page.getByRole("button", { name: "Sign in" }).click();
  // The redirect target depends on ?next, so only assert we left the form.
  await expect(page).not.toHaveURL(/\/admin\/login/);
}

interface SeedMatch {
  sport: "football" | "cricket";
  homeTeam: string;
  awayTeam: string;
  tournament: string;
  matchDate: string;
  matchTime: string;
  venue: string;
  cricketFormat?: "T20" | "ODI" | "Test";
}

const TOURNAMENTS = ["ZZ-P6 Alpha Cup", "ZZ-P6 Beta League", "ZZ-P6 Gamma Series"];
const CRICKET_FORMATS = ["T20", "ODI", "Test"] as const;

export const SEED_DATES = {
  get today() {
    return dhakaToday();
  },
  get yesterday() {
    return addDays(dhakaToday(), -1);
  },
  get tomorrow() {
    return addDays(dhakaToday(), 1);
  },
};

function buildSeedMatches(): SeedMatch[] {
  const today = SEED_DATES.today;
  const matches: SeedMatch[] = [];

  for (let index = 0; index < 22; index += 1) {
    const sport = index % 2 === 0 ? "football" : "cricket";
    const hour = 8 + Math.floor(index / 2);
    matches.push({
      sport,
      homeTeam: `ZZ-P6 Team A${index + 1}`,
      awayTeam: `ZZ-P6 Team B${index + 1}`,
      tournament: TOURNAMENTS[index % TOURNAMENTS.length],
      matchDate: today,
      matchTime: `${String(hour).padStart(2, "0")}:${index % 2 === 0 ? "00" : "30"}`,
      venue: `ZZ-P6 Venue ${index + 1}`,
      ...(sport === "cricket"
        ? { cricketFormat: CRICKET_FORMATS[index % CRICKET_FORMATS.length] }
        : {}),
    });
  }

  // Search target with a distinctive team name.
  matches.push({
    sport: "football",
    homeTeam: "ZZ-P6 Alpha United",
    awayTeam: "ZZ-P6 Alpha City",
    tournament: "ZZ-P6 Alpha Cup",
    matchDate: today,
    matchTime: "21:00",
    venue: "ZZ-P6 Alpha Ground",
  });

  // Asia/Dhaka boundary fixtures: 23:30 today and 00:15 tomorrow.
  matches.push({
    sport: "football",
    homeTeam: "ZZ-P6 Night Owl",
    awayTeam: "ZZ-P6 Midnight XI",
    tournament: "ZZ-P6 Timezone Cup",
    matchDate: today,
    matchTime: "23:30",
    venue: "ZZ-P6 Late Ground",
  });
  matches.push({
    sport: "cricket",
    homeTeam: "ZZ-P6 Early Bird",
    awayTeam: "ZZ-P6 Dawn XI",
    tournament: "ZZ-P6 Timezone Cup",
    matchDate: addDays(today, 1),
    matchTime: "00:15",
    venue: "ZZ-P6 Dawn Ground",
    cricketFormat: "T20",
  });

  matches.push({
    sport: "football",
    homeTeam: "ZZ-P6 Yesterday FC",
    awayTeam: "ZZ-P6 Past United",
    tournament: "ZZ-P6 Archive Cup",
    matchDate: addDays(today, -1),
    matchTime: "19:00",
    venue: "ZZ-P6 Archive Ground",
  });
  matches.push({
    sport: "cricket",
    homeTeam: "ZZ-P6 Old Overs",
    awayTeam: "ZZ-P6 Bygone CC",
    tournament: "ZZ-P6 Archive Cup",
    matchDate: addDays(today, -1),
    matchTime: "20:00",
    venue: "ZZ-P6 Archive Ground",
    cricketFormat: "ODI",
  });

  return matches;
}

/** Remove only records created by these tests, never a real user's fixtures. */
export async function removeTestMatches(api: APIRequestContext): Promise<number> {
  let removed = 0;
  for (let guard = 0; guard < 40; guard += 1) {
    const response = await api.get("/api/admin/matches?limit=100");
    if (!response.ok()) throw new Error(`List failed: ${response.status()}`);
    const body = (await response.json()) as {
      data: Array<{ _id: string; homeTeam: string; awayTeam: string; tournament: string }>;
    };
    const testRows = body.data.filter(
      (match) =>
        match.tournament.startsWith("ZZ-P6") ||
        match.homeTeam.startsWith("P6 UI") ||
        match.awayTeam.startsWith("P6 UI")
    );
    if (testRows.length === 0) break;
    for (const match of testRows) {
      // The route requires application/json for mutations (CSRF guard), so an
      // empty JSON body must be sent even though DELETE reads nothing.
      const deleted = await api.delete(`/api/admin/matches/${match._id}`, {
        data: {},
      });
      if (deleted.ok()) removed += 1;
    }
  }
  return removed;
}

export async function seedMatches(api: APIRequestContext): Promise<SeedMatch[]> {
  const matches = buildSeedMatches();
  for (const match of matches) {
    const response = await api.post("/api/admin/matches", { data: match });
    if (response.status() !== 201) {
      throw new Error(`Seed failed (${response.status()}): ${await response.text()}`);
    }
  }
  return matches;
}

export async function adminTotal(
  api: APIRequestContext,
  query = ""
): Promise<number> {
  const params = new URLSearchParams(query);
  params.set("limit", "1");
  const response = await api.get(`/api/admin/matches?${params.toString()}`);
  if (!response.ok()) throw new Error(`Admin total failed: ${response.status()}`);
  const body = (await response.json()) as { total: number };
  return body.total;
}

export async function adminFind(
  api: APIRequestContext,
  query: string
): Promise<Array<Record<string, unknown>>> {
  const params = new URLSearchParams(query);
  params.set("limit", "100");
  const response = await api.get(`/api/admin/matches?${params.toString()}`);
  if (!response.ok()) throw new Error(`Admin find failed: ${response.status()}`);
  const body = (await response.json()) as { data: Array<Record<string, unknown>> };
  return body.data;
}

export async function waitForAdminList(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { name: "Manage Matches" })).toBeVisible();
}

/** Three test users of the UI: public, admin list and the create form. */
export async function gotoReady(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "networkidle" });
}

/** Fresh fixtures for one spec file: remove leftovers, then seed. */
export async function setupSuite(): Promise<AdminApi> {
  const admin = await createAdminApi();
  await removeTestMatches(admin.api);
  await seedMatches(admin.api);
  return admin;
}

export async function teardownSuite(admin: AdminApi): Promise<void> {
  await removeTestMatches(admin.api);
  await admin.api.dispose();
}


