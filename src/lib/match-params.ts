/**
 * Filter state shared by the server page and the client filter controls.
 *
 * Kept free of server-only imports (no zod, no database) so client components
 * can build URLs from the same definitions the server parses with.
 */

export type MatchSport = "football" | "cricket";

export const MATCHES_PAGE_SIZE = 20;

export interface MatchFilterState {
  /** "date" shows one day; "range" uses from/to and ignores `date`. */
  mode: "date" | "range";
  /** Always a valid YYYY-MM-DD; defaults to today in Asia/Dhaka. */
  date: string;
  from?: string;
  to?: string;
  sport?: MatchSport;
  tournament?: string;
  /** Team-name search term (URL param `q`). */
  q?: string;
  page: number;
  limit: number;
}

export type FilterKey =
  | "date"
  | "from"
  | "to"
  | "sport"
  | "tournament"
  | "q"
  | "page";

export type FilterUpdates = Partial<
  Record<FilterKey, string | number | null | undefined>
>;

/**
 * Serialize filters to query params. In range mode the date param is omitted so
 * a shared URL stays unambiguous; in date mode the current date is always
 * included so the link reproduces the same view.
 */
export function filtersToSearchParams(filters: MatchFilterState): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.mode === "range") {
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  } else {
    params.set("date", filters.date);
  }

  if (filters.sport) params.set("sport", filters.sport);
  if (filters.tournament) params.set("tournament", filters.tournament);
  if (filters.q) params.set("q", filters.q);
  if (filters.page > 1) params.set("page", String(filters.page));

  return params;
}

/**
 * Build a homepage URL from the current filters plus overrides.
 * Page resets to 1 unless `resetPage` is false.
 */
export function buildMatchHref(
  filters: MatchFilterState,
  updates: FilterUpdates = {},
  options: { resetPage?: boolean } = {}
): string {
  const params = filtersToSearchParams(filters);
  const { resetPage = true } = options;

  if (resetPage) params.delete("page");

  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined || value === null || value === "") {
      params.delete(key);
    } else {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `/?${queryString}` : "/";
}

/** URL for a specific page of the current result set. */
export function buildPageHref(filters: MatchFilterState, page: number): string {
  return buildMatchHref(filters, { page: page > 1 ? page : null }, { resetPage: false });
}

/** True when anything other than the default "today" view is applied. */
export function hasActiveFilters(
  filters: MatchFilterState,
  today: string
): boolean {
  return (
    filters.mode === "range" ||
    filters.date !== today ||
    Boolean(filters.sport || filters.tournament || filters.q) ||
    filters.page > 1
  );
}
