import Link from "next/link";
import { DateNavigator } from "@/components/matches/date-navigator";
import { DateRangeSelector } from "@/components/matches/date-range-selector";
import { SportTabs } from "@/components/matches/sport-tabs";
import { TournamentFilter } from "@/components/matches/tournament-filter";
import { TeamSearch } from "@/components/matches/team-search";
import { FiltersPopover } from "@/components/matches/filters-popover";
import { hasActiveFilters, type MatchFilterState } from "@/lib/match-params";

interface ControlBarProps {
  filters: MatchFilterState;
  tournaments: string[];
  today: string;
  tomorrow: string;
}

/**
 * Slim filter bar directly above the match columns. Sport tabs come first,
 * then date navigation; range, tournament and search are inline on desktop and
 * inside the Filters popover below lg.
 */
export function ControlBar({ filters, tournaments, today, tomorrow }: ControlBarProps) {
  const showReset = hasActiveFilters(filters, today);

  return (
    <section
      aria-label="Schedule controls"
      className="rounded-xl border border-border bg-card/70 px-2 py-2"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <SportTabs filters={filters} />

        <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:block" />

        <DateNavigator filters={filters} today={today} tomorrow={tomorrow} />

        <div className="hidden min-w-0 flex-wrap items-center gap-2 lg:flex">
          <DateRangeSelector
            key={`${filters.mode}:${filters.from ?? ""}:${filters.to ?? ""}`}
            filters={filters}
          />
          <TournamentFilter filters={filters} tournaments={tournaments} />
          <TeamSearch filters={filters} />
        </div>

        <div className="ms-auto flex items-center gap-2 lg:hidden">
          <FiltersPopover filters={filters} tournaments={tournaments} />
        </div>

        {showReset && (
          <Link
            href="/"
            className="rounded-md text-[11px] font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Reset
          </Link>
        )}
      </div>
    </section>
  );
}
