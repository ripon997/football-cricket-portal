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
  // Pure UTC calendar arithmetic on the parsed numbers: no timezone can shift
  // the result, because we only read back UTC components.
  const shifted = new Date(Date.UTC(year, month - 1, day + n));
  return toDateString(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate()
  );
}

/**
 * Whole calendar days from `from` to `to` (both "YYYY-MM-DD"), so
 * daysBetween("2026-11-26", "2026-11-30") === 4. Negative when `to` is earlier.
 * Uses UTC arithmetic only, never `new Date("YYYY-MM-DD")`.
 */
export function daysBetween(from: string, to: string): number {
  if (!isValidDateStr(from) || !isValidDateStr(to)) {
    throw new Error("Invalid date string: expected YYYY-MM-DD");
  }

  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const MS_PER_DAY = 24 * MS_PER_HOUR;
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / MS_PER_DAY
  );
}

function toDateString(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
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

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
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

/** "2026-11-26" -> "26 November". Same Dhaka wall-clock parsing, no year. */
export function formatDayMonth(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const { month, day } = parseDateParts(dateStr);
  return `${day} ${MONTHS_LONG[month - 1]}`;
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

/**
 * Label for a match that may span several days (cricket Test matches).
 *
 * - single day: the usual medium date, e.g. "Thu, 26 Nov 2026"
 * - same month: "26-30 Nov" (or "26-30 Nov 2026" with `includeYear`)
 * - same year: "29 Nov - 3 Dec" (or "... 2026" with `includeYear`)
 * - different year: "29 Dec 2026 - 2 Jan 2027"
 *
 * Plain string/number arithmetic only, and a missing/blank endDate is treated
 * as a single-day match so legacy documents keep rendering as before.
 */
export function formatMatchDateRange(
  matchDate: string,
  endDate?: string | null,
  options: { includeYear?: boolean } = {}
): string {
  if (!endDate || endDate === matchDate) return formatDateMedium(matchDate);
  if (!isValidDateStr(matchDate) || !isValidDateStr(endDate)) return matchDate;

  const start = parseDateParts(matchDate);
  const end = parseDateParts(endDate);
  const startMonth = MONTHS_SHORT[start.month - 1];
  const endMonth = MONTHS_SHORT[end.month - 1];
  const { includeYear = false } = options;

  if (start.year === end.year && start.month === end.month) {
    const base = `${start.day}-${end.day} ${startMonth}`;
    return includeYear ? `${base} ${start.year}` : base;
  }

  if (start.year === end.year) {
    const base = `${start.day} ${startMonth} - ${end.day} ${endMonth}`;
    return includeYear ? `${base} ${start.year}` : base;
  }

  return `${start.day} ${startMonth} ${start.year} - ${end.day} ${endMonth} ${end.year}`;
}

/**
 * "Day 3 of 5" for a multi-day match, or null for a single-day match. Used as
 * neutral schedule information (which day of the fixture a covered date is).
 */
export function formatDayOfSpan(
  matchDate: string,
  endDate: string | null | undefined,
  currentDate: string
): string | null {
  if (!endDate) return null;
  const total = daysBetween(matchDate, endDate) + 1;
  if (total <= 1) return null;
  const current = daysBetween(matchDate, currentDate) + 1;
  if (current < 1 || current > total) return null;
  return `Day ${current} of ${total}`;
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
