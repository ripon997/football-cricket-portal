import { CircleDot, Goal } from "lucide-react";
import { MatchCard } from "@/components/matches/match-card";
import { cn } from "@/lib/utils";
import type { PublicMatch } from "@/services/match.service";
import type { MatchSport } from "@/lib/match-params";

const SPORT_META = {
  cricket: {
    label: "Cricket",
    emptyLabel: "No cricket matches",
    icon: CircleDot,
    text: "text-cricket",
    border: "border-t-cricket",
  },
  football: {
    label: "Football",
    emptyLabel: "No football matches",
    icon: Goal,
    text: "text-football",
    border: "border-t-football",
  },
} as const;

interface SportPanelProps {
  sport: MatchSport;
  matches: PublicMatch[];
  /** Total matches for the current filters (not just this page). */
  total: number;
  view: "date" | "range";
  currentDate: string;
  /** Full-width multi-column layout when only one sport is shown. */
  wide?: boolean;
}

/**
 * One sport's schedule. On desktop the panel is sized by the remaining
 * viewport height and only its card list scrolls; the header stays pinned at
 * the top of the column. On mobile the page scrolls normally.
 */
export function SportPanel({
  sport,
  matches,
  total,
  view,
  currentDate,
  wide = false,
}: SportPanelProps) {
  const meta = SPORT_META[sport];
  const Icon = meta.icon;
  const headingId = `${sport}-matches-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border border-t-2 bg-card/60",
        meta.border,
        "lg:min-h-0 lg:flex-1"
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-card/80 px-3 py-1.5">
        <h2
          id={headingId}
          className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em] text-foreground"
        >
          <Icon className={cn("size-3.5 shrink-0", meta.text)} aria-hidden="true" />
          {meta.label}
        </h2>
        <p className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold tabular-nums text-secondary-foreground">
          {total} {total === 1 ? "match" : "matches"}
        </p>
      </header>

      {matches.length === 0 ? (
        <p className="px-3 py-6 text-center text-xs text-muted-foreground">
          {meta.emptyLabel}
        </p>
      ) : (
        <div className="column-fade relative lg:min-h-0 lg:flex-1">
          <div
            className={cn(
              "column-scroll @container lg:h-full lg:overflow-y-auto",
              "px-2 py-2"
            )}
          >
            <ol
              className={cn(
                "grid grid-cols-1 gap-2",
                // Keep every card at least ~320px wide: a column narrower than
                // ~648px of content gets one card per row, then two. A
                // single-sport view never goes beyond three columns, so cards
                // stay generous.
                wide
                  ? "@min-[648px]:grid-cols-2 @min-[1400px]:grid-cols-3"
                  : "@min-[648px]:grid-cols-2"
              )}
            >
              {matches.map((match) => (
                <li key={match.id} className="min-w-0">
                  <MatchCard match={match} view={view} currentDate={currentDate} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
