import { addDays, getTodayDhaka } from "@/lib/date";
import {
  dateQuerySchema,
  pageQuerySchema,
  publicMatchesQuerySchema,
  searchQuerySchema,
  sportQuerySchema,
  tournamentQuerySchema,
} from "@/validations/query";
import {
  MATCHES_PAGE_SIZE,
  type MatchFilterState,
  type MatchSport,
} from "@/lib/match-params";
import type { MatchFilters } from "@/services/match.service";

export type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function optional(schema: { safeParse: (value: unknown) => { success: boolean; data?: unknown } }, value: string | undefined) {
  if (value === undefined) return undefined;
  const result = schema.safeParse(value);
  return result.success ? (result.data as string) : undefined;
}

/**
 * Turn URL search params into a safe filter state for the public page.
 *
 * The existing query Zod schema validates the whole set first. If anything is
 * invalid (bad date, from > to, limit > 100, ...) we do not error out: each
 * field is revalidated on its own, invalid ones are dropped, and the page falls
 * back to "today in Dhaka". This is what keeps shared or hand-edited URLs from
 * ever crashing the homepage.
 */
export function parsePublicFilters(raw: RawSearchParams): MatchFilterState {
  const today = getTodayDhaka();

  const dateRaw = firstValue(raw.date);
  const fromRaw = firstValue(raw.from);
  const toRaw = firstValue(raw.to);
  const sportRaw = firstValue(raw.sport);
  const tournamentRaw = firstValue(raw.tournament);
  const searchRaw = firstValue(raw.q) ?? firstValue(raw.search);
  const pageRaw = firstValue(raw.page);

  const whole = publicMatchesQuerySchema.safeParse({
    date: dateRaw,
    from: fromRaw,
    to: toRaw,
    sport: sportRaw,
    tournament: tournamentRaw,
    search: searchRaw,
    page: pageRaw,
    limit: undefined,
  });

  if (whole.success) {
    const parsed = whole.data;
    const isRange = Boolean(parsed.from || parsed.to);
    return {
      mode: isRange ? "range" : "date",
      date: parsed.date ?? today,
      from: isRange ? parsed.from : undefined,
      to: isRange ? parsed.to : undefined,
      sport: parsed.sport,
      tournament: parsed.tournament,
      q: parsed.search,
      page: parsed.page,
      limit: MATCHES_PAGE_SIZE,
    };
  }

  // ---- graceful per-field fallback ----
  const date = optional(dateQuerySchema, dateRaw) ?? today;
  const from = optional(dateQuerySchema, fromRaw);
  const to = optional(dateQuerySchema, toRaw);
  const rangeIsValid = Boolean(from || to) && (!from || !to || from <= to);
  const sport = optional(sportQuerySchema, sportRaw) as MatchSport | undefined;
  const tournament = optional(tournamentQuerySchema, tournamentRaw);
  const q = optional(searchQuerySchema, searchRaw);
  const pageResult = pageRaw ? pageQuerySchema.safeParse(pageRaw) : null;
  const page = pageResult?.success ? pageResult.data : 1;

  return {
    mode: rangeIsValid ? "range" : "date",
    date: rangeIsValid ? today : date,
    from: rangeIsValid ? from : undefined,
    to: rangeIsValid ? to : undefined,
    sport,
    tournament,
    q,
    page,
    limit: MATCHES_PAGE_SIZE,
  };
}

/** Tomorrow's Dhaka date, used by the "Tomorrow" shortcut. */
export function getTomorrowDhaka(): string {
  return addDays(getTodayDhaka(), 1);
}

/**
 * Map the UI filter state onto the service filters.
 *
 * In range mode `date` is dropped entirely so `from`/`to` unambiguously win;
 * the UI still keeps a date around for the calendar (it is simply inactive).
 */
export function toMatchFilters(filters: MatchFilterState): MatchFilters {
  const isRange = filters.mode === "range";
  return {
    date: isRange ? undefined : filters.date,
    from: isRange ? filters.from : undefined,
    to: isRange ? filters.to : undefined,
    sport: filters.sport,
    tournament: filters.tournament,
    search: filters.q,
  };
}
