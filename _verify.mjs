// Throwaway browser verification for the match serialization fix.
// Deleted immediately after use; not part of the project.
import { chromium } from "@playwright/test";

process.loadEnvFile(".env.local");
const BASE = "http://localhost:3000";
const problems = [];
const SERIAL = /Only plain objects|with toJSON|Objects with toJSON|serializ/i;

const browser = await chromium.launch();
const page = await browser.newPage();
page.on("console", (msg) => {
  if (msg.type() === "error") problems.push(`console.error: ${msg.text()}`);
});
page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
page.on("response", (res) => {
  if (res.status() >= 500) problems.push(`HTTP ${res.status()} ${res.url()}`);
});

const step = (name) => console.log(`\n== ${name}`);

async function selectOption(triggerId, optionName) {
  await page.click(`#${triggerId}`);
  await page.getByRole("option", { name: optionName, exact: true }).click();
}

step("login");
await page.goto(`${BASE}/admin/login`);
await page.fill("#email", process.env.ADMIN_EMAIL ?? "");
await page.fill("#password", process.env.ADMIN_PASSWORD ?? "");
await page.click('button[type="submit"]');
await page.waitForURL(/\/admin\/matches/, { timeout: 60000 });
console.log("logged in:", page.url());

async function createMatch({ sport, home, away, tournament, venue, format }) {
  step(`create ${sport}: ${home} vs ${away}`);
  await page.goto(`${BASE}/admin/matches/new`);
  await selectOption("sport", sport === "cricket" ? "Cricket" : "Football");
  if (format) await selectOption("cricketFormat", format);
  await page.fill("#homeTeam", home);
  await page.fill("#awayTeam", away);
  await page.fill("#tournament", tournament);
  await page.fill("#venue", venue);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/admin\/matches(\?|$)/, { timeout: 60000 });
  await page.waitForSelector("table");
  console.log("created, now at", page.url());
}

await createMatch({
  sport: "football",
  home: "ZZ Verify Football A",
  away: "ZZ Verify Football B",
  tournament: "ZZ Verify Cup",
  venue: "ZZ Verify Ground",
});

await createMatch({
  sport: "cricket",
  home: "ZZ Verify Cricket A",
  away: "ZZ Verify Cricket B",
  tournament: "ZZ Verify Cup",
  venue: "ZZ Verify Oval",
  format: "T20",
});

step("admin list page");
await page.goto(`${BASE}/admin/matches`);
await page.getByText("ZZ Verify Football A", { exact: true }).waitFor();
await page.getByText("ZZ Verify Cricket A", { exact: true }).waitFor();
console.log("rows visible; html has T20 badge:", (await page.content()).includes("T20"));

step("admin new page");
await page.goto(`${BASE}/admin/matches/new`);
await page.locator("#homeTeam").waitFor();
console.log("new form rendered");

step("admin edit page (cricket -> football)");
await page.goto(`${BASE}/admin/matches?q=ZZ+Verify+Cricket+A`);
await page.getByRole("link", { name: /Edit ZZ Verify Cricket A/ }).click();
await page.waitForURL(/\/edit$/, { timeout: 60000 });
await page.locator("#homeTeam").waitFor();
console.log("edit form values:", await page.locator("#homeTeam").inputValue(), "|", await page.locator("#matchTime").inputValue());
await selectOption("sport", "Football");
await page.waitForTimeout(300);
console.log("cricketFormat field hidden:", await page.locator("#cricketFormat").count());
await page.click('button[type="submit"]');
await page.waitForURL(/\/admin\/matches(\?|$)/, { timeout: 60000 });
await page.getByText("ZZ Verify Cricket A", { exact: true }).waitFor();
console.log("saved; param:", new URL(page.url()).searchParams.toString() || "(none)");

step("public homepage (no filters)");
await page.goto(`${BASE}/`);
await page.getByRole("heading", { name: /fixtures, day by day/i }).waitFor();
await page.getByText("ZZ Verify Football A", { exact: true }).waitFor();
console.log("homepage rendered with fixtures");

step("public homepage (filters)");
for (const query of [
  "?sport=cricket",
  "?tournament=ZZ+Verify+Cup",
  "?search=ZZ+Verify",
  "?from=2026-11-01&to=2026-12-31",
]) {
  await page.goto(`${BASE}/${query}`);
  await page.getByRole("heading", { name: /^Matches$/ }).waitFor();
  console.log(`${query} -> rendered, fixtures text:`, (await page.locator("main").innerText()).match(/\d+ fixtures?/)?.[0] ?? "none");
}

step("delete football match");
await page.goto(`${BASE}/admin/matches?q=ZZ+Verify+Football+A`);
await page.getByRole("button", { name: /Delete ZZ Verify Football A/ }).click();
await page.getByRole("button", { name: "Delete match", exact: true }).click();
await page.getByText("ZZ Verify Football A", { exact: true }).waitFor({ state: "detached", timeout: 30000 });
console.log("deleted, list now has football row:", await page.getByText("ZZ Verify Football A", { exact: true }).count());

step("delete cricket match");
await page.goto(`${BASE}/admin/matches?q=ZZ+Verify+Cricket+A`);
await page.getByRole("button", { name: /Delete ZZ Verify Cricket A/ }).click();
await page.getByRole("button", { name: "Delete match", exact: true }).click();
await page.getByText("ZZ Verify Cricket A", { exact: true }).waitFor({ state: "detached", timeout: 30000 });
console.log("deleted, list now has cricket row:", await page.getByText("ZZ Verify Cricket A", { exact: true }).count());

await browser.close();

const serialization = problems.filter((p) => SERIAL.test(p));
console.log("\n== problems:", problems.length);
for (const p of problems) console.log("-", p);
console.log("serialization errors:", serialization.length);
process.exit(serialization.length > 0 ? 1 : 0);
