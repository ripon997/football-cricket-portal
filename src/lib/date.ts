/**
 * Asia/Dhaka date/time helpers.
 *
 * Strategy: All public inputs and outputs are plain strings -- dates as
 * "YYYY-MM-DD" and times as "HH:mm". We deliberately never call
 * `new Date("YYYY-MM-DD")`, because that parses the string as UTC midnight and
 * the resulting wall-clock date depends on the machine's local timezone.
 *
 * Instead we use `Intl.DateTimeFormat` with `timeZone: "Asia/Dhaka"` to convert
 * between absolute instants and Dhaka wall-clock dates/times. This makes the
 * results correct regardless of the server or client timezone. Bangladesh does
 * not currently observe daylight-saving time, so 24-hour calendar-day arithmetic
 * is safe here.
 */

const DHAKA_TIMEZONE = "Asia/Dhaka";

// en-CA gives ISO-like ordering (YYYY-MM-DD) from formatToParts.
const dhakaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: DHAKA_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getDhakaParts(date: Date): { year: number; month: number; day: number } {
  const parts = dhakaDateFormatter.formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

const MS_PER_HOUR = 60 * 60 * 1000;
// Bangladesh is UTC+6 (no DST). A "YYYY-MM-DD" at 12:00 Dhaka equals that UTC
// instant minus 6 hours. Using noon avoids any edge-of-offset ambiguity.
const DHAKA_OFFSET_MS = 6 * MS_PER_HOUR;

/**
 * Return today's date in Asia/Dhaka as "YYYY-MM-DD".
 */
export function getTodayDhaka(): string {
  const { year, month, day } = getDhakaParts(new Date());
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Add `n` calendar days to a "YYYY-MM-DD" date (in Dhaka time) and return the
 * resulting "YYYY-MM-DD" string.
 */
export function addDays(dateStr: string, n: number): string {
  if (!isValidDateStr(dateStr)) {
    throw new Error("Invalid date string: expected YYYY-MM-DD");
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  // Instant for `dateStr` at 12:00 Dhaka.
  const baseInstant = Date.UTC(year, month - 1, day, 12, 0, 0) - DHAKA_OFFSET_MS;
  const shifted = baseInstant + n * 24 * MS_PER_HOUR;
  const { year: ny, month: nm, day: nd } = getDhakaParts(new Date(shifted));
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}-${String(nd).padStart(2, "0")}`;
}

/**
 * Validate a "YYYY-MM-DD" string (calendar-correct, not just a regex).
 */
export function isValidDateStr(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12) return false;
  // Days in month: day 0 of the next month is the last day of this month.
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day >= 1 && day <= lastDay;
}

/**
 * Validate an "HH:mm" time string (24-hour, 00:00-23:59).
 */
export function isValidTimeStr(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/* ------------------------------------------------------------------------- *
 * Display helpers
 *
 * These are deliberately string/number-only: a "YYYY-MM-DD" value is split
 * into integers and, where a weekday is needed, built with `Date.UTC`. We never
 * call `new Date("YYYY-MM-DD")`, so output is identical on every machine and
 * never shifts with the server or browser timezone.
 * ------------------------------------------------------------------------- */

const MONTHS_SHORT = [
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
] as const;

const WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [year, month, day] = dateStr.split("-").map(Number);
  return { year, month, day };
}

/** "2026-11-26" -> "26 Nov 2026". Returns the input unchanged if invalid. */
export function formatDateShort(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const { year, month, day } = parseDateParts(dateStr);
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

/** "2026-11-26" -> "Thu, 26 Nov 2026". */
export function formatDateMedium(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const { year, month, day } = parseDateParts(dateStr);
  const weekday = WEEKDAYS_LONG[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday.slice(0, 3)}, ${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

/** "2026-11-26" -> "Thursday, 26 Nov 2026". */
export function formatDateLong(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const { year, month, day } = parseDateParts(dateStr);
  const weekday = WEEKDAYS_LONG[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

/** "19:30" -> "7:30 PM". Returns the input unchanged if invalid. */
export function formatTime12h(timeStr: string): string {
  if (!isValidTimeStr(timeStr)) return timeStr;
  const [hourText, minute] = timeStr.split(":");
  const hour = Number(hourText);
  const suffix = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minute} ${suffix}`;
}

/** Human label for a date range, e.g. "1 Dec 2026 – 5 Dec 2026". */
export function formatDateRange(from?: string, to?: string): string {
  if (from && to) return `${formatDateShort(from)} – ${formatDateShort(to)}`;
  if (from) return `From ${formatDateShort(from)}`;
  if (to) return `Until ${formatDateShort(to)}`;
  return "";
}

/**
 * Shift a (year, month) pair by `delta` months. Used by the calendar picker;
 * month is 1-12. Returns a normalized pair.
 */
export function shiftMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  const zeroBased = year * 12 + (month - 1) + delta;
  return { year: Math.floor(zeroBased / 12), month: (zeroBased % 12) + 1 };
}
