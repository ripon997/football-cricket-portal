import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarRange, SlidersHorizontal } from "lucide-react";
import { FilterBar } from "@/components/matches/filter-bar";
import { MatchList, EmptyMatches } from "@/components/matches/match-list";
import { Pagination } from "@/components/matches/pagination";
import { ScheduleSkeleton } from "@/components/matches/schedule-skeleton";
import {
  getTomorrowDhaka,
  parsePublicFilters,
  toMatchFilters,
  type RawSearchParams,
} from "@/lib/public-filters";
import { formatDateLong, formatDateRange, getTodayDhaka } from "@/lib/date";
import { getPublicMatches, getTournamentOptions } from "@/services/match.service";

const title = "Football & Cricket Schedule in Dhaka";
const description =
  "Browse football and cricket fixtures in Dhaka by date, sport, tournament or team. Kick-off times are shown in Asia/Dhaka (BST, UTC+6).";

export const metadata: Metadata = {
  title: { absolute: `${title} | Matchday Dhaka` },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    siteName: "Matchday Dhaka",
    locale: "en_US",
    type: "website",
  },
};

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
      <section className="hero-glow rounded-3xl border border-border/70 px-5 py-9 sm:px-8 sm:py-12">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <CalendarRange className="size-4" aria-hidden="true" />
          Dhaka · BST (UTC+6)
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          Football &amp; cricket fixtures, day by day
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every fixture scheduled in Dhaka time — pick a day, narrow by sport,
          tournament or team, and know exactly when and where to watch.
        </p>
      </section>

      <div className="mt-6 sm:mt-8">
        <Suspense fallback={<ScheduleSkeleton />}>
          <Schedule searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Schedule({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  // Request-time boundary: "today in Dhaka" depends on the current instant, so
  // it must be computed at request time, never during shell prerendering.
  await connection();

  const raw = (await searchParams) as RawSearchParams;
  const filters = parsePublicFilters(raw);
  const today = getTodayDhaka();
  const tomorrow = getTomorrowDhaka();

  // The match query and the tournament select options are cached together under
  // the "matches" tag, so an admin change refreshes both.
  const [tournaments, result] = await Promise.all([
    getTournamentOptions(),
    getPublicMatches(toMatchFilters(filters), filters.page, filters.limit),
  ]);

  const isRange = filters.mode === "range";
  const resultDates = new Set(result.data.map((match) => match.matchDate));
  const groupByDate = isRange || resultDates.size > 1;
  const viewLabel = isRange
    ? formatDateRange(filters.from, filters.to) || "Any date"
    : formatDateLong(filters.date);

  return (
    <div className="space-y-8">
      <FilterBar filters={filters} tournaments={tournaments} today={today} tomorrow={tomorrow} />

      <section aria-labelledby="results-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <h2
              id="results-heading"
              className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground"
            >
              <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
              Matches
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {isRange ? "Date range" : "Single date"}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{viewLabel}</span>
            </p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {result.total === 0
              ? "No fixtures"
              : `${result.total} ${result.total === 1 ? "fixture" : "fixtures"}`}
            {result.totalPages > 1 && ` · page ${result.page} of ${result.totalPages}`}
          </p>
        </div>

        {result.data.length === 0 ? (
          <EmptyMatches isRange={isRange} />
        ) : (
          <MatchList matches={result.data} groupByDate={groupByDate} />
        )}

        <Pagination filters={filters} page={result.page} totalPages={result.totalPages} />
      </section>
    </div>
  );
}
