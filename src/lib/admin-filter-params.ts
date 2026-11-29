import {
  dateQuerySchema,
  pageQuerySchema,
  searchQuerySchema,
  sportQuerySchema,
} from "@/validations/query";
import { MATCHES_PAGE_SIZE, type MatchSport } from "@/lib/match-params";

/**
 * Filter state for the admin match table.
 *
 * Unlike the public schedule there is no default date: an admin needs to see
 * everything unless a filter is explicitly applied. Validation reuses the same
 * Zod field schemas as the public page, so a hand-edited URL can never throw —
 * invalid values are simply dropped.
 */
export interface AdminFilterState {
  sport?: MatchSport;
  date?: string;
  q?: string;
  page: number;
  limit: number;
}

export type RawAdminSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseAdminFilters(raw: RawAdminSearchParams): AdminFilterState {
  const sportRaw = firstValue(raw.sport);
  const dateRaw = firstValue(raw.date);
  const searchRaw = firstValue(raw.q);
  const pageRaw = firstValue(raw.page);

  const sport = sportRaw ? sportQuerySchema.safeParse(sportRaw) : null;
  const date = dateRaw ? dateQuerySchema.safeParse(dateRaw) : null;
  const search = searchRaw ? searchQuerySchema.safeParse(searchRaw) : null;
  const page = pageRaw ? pageQuerySchema.safeParse(pageRaw) : null;

  return {
    sport: sport?.success ? sport.data : undefined,
    date: date?.success ? date.data : undefined,
    q: search?.success ? search.data : undefined,
    page: page?.success ? page.data : 1,
    limit: MATCHES_PAGE_SIZE,
  };
}

type AdminFilterUpdates = Partial<
  Record<"sport" | "date" | "q" | "page", string | number | null | undefined>
>;

/**
 * Build a /admin/matches URL from the current filters plus overrides.
 * Any filter change resets to page 1 unless `resetPage` is false.
 */
export function buildAdminMatchesHref(
  filters: AdminFilterState,
  updates: AdminFilterUpdates = {},
  options: { resetPage?: boolean } = {}
): string {
  const params = new URLSearchParams();

  if (filters.sport) params.set("sport", filters.sport);
  if (filters.date) params.set("date", filters.date);
  if (filters.q) params.set("q", filters.q);
  if (filters.page > 1) params.set("page", String(filters.page));

  if (options.resetPage !== false) params.delete("page");

  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined || value === null || value === "") {
      params.delete(key);
    } else {
      params.set(key, String(value));
    }
  }

  // Page 1 is the canonical unfiltered default, so it never appears in the URL.
  if (params.get("page") === "1") params.delete("page");

  const query = params.toString();
  return query ? `/admin/matches?${query}` : "/admin/matches";
}

export function hasAdminFilters(filters: AdminFilterState): boolean {
  return Boolean(filters.sport || filters.date || filters.q);
}
