import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { DateNavigator } from "@/components/matches/date-navigator";
import { DateRangeSelector } from "@/components/matches/date-range-selector";
import { SportTabs } from "@/components/matches/sport-tabs";
import { TournamentFilter } from "@/components/matches/tournament-filter";
import { TeamSearch } from "@/components/matches/team-search";
import {
  buildMatchHref,
  hasActiveFilters,
  type MatchFilterState,
} from "@/lib/match-params";
import { formatDateLong, formatDateRange } from "@/lib/date";

interface FilterBarProps {
  filters: MatchFilterState;
  tournaments: string[];
  today: string;
  tomorrow: string;
}

export function FilterBar({ filters, tournaments, today, tomorrow }: FilterBarProps) {
  const isRange = filters.mode === "range";
  const active = hasActiveFilters(filters, today);

  return (
    <section
      aria-labelledby="filters-heading"
      className="rounded-2xl border border-border bg-card/60 p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="filters-heading"
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground"
        >
          <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
          Filters
        </h2>
        {active && (
          <Link
            href="/"
            className="rounded-md text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Reset all filters
          </Link>
        )}
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Date
          </p>
          <DateNavigator filters={filters} today={today} tomorrow={tomorrow} />
          <div className="mt-4">
            {/* Keyed by the URL range so back/forward remounts fresh inputs. */}
            <DateRangeSelector
              key={`${filters.mode}:${filters.from ?? ""}:${filters.to ?? ""}`}
              filters={filters}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Sport
            </p>
            <SportTabs filters={filters} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TournamentFilter filters={filters} tournaments={tournaments} />
            <TeamSearch filters={filters} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs">
        <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold uppercase tracking-wide text-primary">
          {isRange ? "Date range view" : "Single date view"}
        </span>
        <span className="text-muted-foreground">
          {isRange
            ? formatDateRange(filters.from, filters.to) || "Any date"
            : formatDateLong(filters.date)}
        </span>

        {filters.sport && (
          <span className="rounded-full border border-border px-2.5 py-1 capitalize text-muted-foreground">
            {filters.sport}
          </span>
        )}
        {filters.tournament && (
          <span className="max-w-full truncate rounded-full border border-border px-2.5 py-1 text-muted-foreground">
            {filters.tournament}
          </span>
        )}
        {filters.q && (
          <span className="max-w-full truncate rounded-full border border-border px-2.5 py-1 text-muted-foreground">
            “{filters.q}”
          </span>
        )}

        {isRange && (
          <Link
            href={buildMatchHref(filters, { from: null, to: null })}
            className="rounded-md px-1 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear range
          </Link>
        )}
      </div>
    </section>
  );
}
