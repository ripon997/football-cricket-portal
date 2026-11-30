import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ControlBar } from "@/components/matches/control-bar";
import { EmptyMatches } from "@/components/matches/empty-matches";
import { Pagination } from "@/components/matches/pagination";
import { ScheduleSkeleton } from "@/components/matches/schedule-skeleton";
import { SportPanel } from "@/components/matches/sport-panel";
import {
  getTomorrowDhaka,
  parsePublicFilters,
  toMatchFilters,
  type RawSearchParams,
} from "@/lib/public-filters";
import { getTodayDhaka } from "@/lib/date";
import {
  getPublicMatches,
  getPublicSportTotals,
  getTournamentOptions,
} from "@/services/match.service";
import { cn } from "@/lib/utils";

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
    <main
      id="main"
      className="mx-auto flex w-full max-w-[110rem] flex-1 flex-col gap-2.5 px-3 py-3 sm:px-5 lg:min-h-0 lg:overflow-hidden"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h1 className="text-sm font-bold tracking-tight text-foreground sm:text-base">
          Football &amp; cricket fixtures{" "}
          <span className="text-xs font-normal text-muted-foreground sm:text-sm">
            · Dhaka (BST, UTC+6)
          </span>
        </h1>
      </div>

      <Suspense fallback={<ScheduleSkeleton />}>
        <Schedule searchParams={searchParams} />
      </Suspense>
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
  const isRange = filters.mode === "range";

  // Matches and tournament options are cached under the "matches" tag, so an
  // admin change refreshes the whole page. Per-sport totals keep each column
  // header accurate for the current filters; a single-sport view reuses the
  // paginated total instead.
  const [tournaments, result, sportTotals] = await Promise.all([
    getTournamentOptions(),
    getPublicMatches(toMatchFilters(filters), filters.page, filters.limit),
    filters.sport
      ? Promise.resolve(null)
      : getPublicSportTotals(toMatchFilters(filters)),
  ]);

  const cricketMatches = result.data.filter((match) => match.sport === "cricket");
  const footballMatches = result.data.filter((match) => match.sport === "football");
  const showCricket = filters.sport !== "football";
  const showFootball = filters.sport !== "cricket";
  const singleSport = Boolean(filters.sport);

  const countLabel =
    result.total === 0
      ? "No fixtures"
      : `${result.total} ${result.total === 1 ? "fixture" : "fixtures"}`;

  return (
    <div className="flex min-h-0 flex-col gap-2.5 lg:flex-1">
      <ControlBar
        filters={filters}
        tournaments={tournaments}
        today={today}
        tomorrow={tomorrow}
      />

      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-muted-foreground">
        <p aria-live="polite">
          <span className="font-semibold text-foreground">{countLabel}</span>
          <span aria-hidden="true"> · </span>
          <span>{isRange ? "Date range" : "Selected date"}</span>
        </p>
        {result.totalPages > 1 && (
          <p className="tabular-nums">
            Page {result.page} of {result.totalPages}
          </p>
        )}
      </div>

      {result.total === 0 ? (
        <EmptyMatches isRange={isRange} />
      ) : (
        <div
          className={cn(
            "grid min-h-0 gap-2.5 lg:grid-rows-[minmax(0,1fr)] lg:flex-1",
            singleSport ? "grid-cols-1" : "lg:grid-cols-2"
          )}
        >
          {showCricket && (
            <SportPanel
              sport="cricket"
              matches={cricketMatches}
              total={sportTotals?.cricket ?? result.total}
              view={isRange ? "range" : "date"}
              currentDate={filters.date}
              wide={singleSport}
            />
          )}
          {showFootball && (
            <SportPanel
              sport="football"
              matches={footballMatches}
              total={sportTotals?.football ?? result.total}
              view={isRange ? "range" : "date"}
              currentDate={filters.date}
              wide={singleSport}
            />
          )}
        </div>
      )}

      <Pagination filters={filters} page={result.page} totalPages={result.totalPages} />
    </div>
  );
}
