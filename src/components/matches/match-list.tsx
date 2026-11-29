import Link from "next/link";
import { SearchX } from "lucide-react";
import { MatchCard } from "@/components/matches/match-card";
import { formatDateLong } from "@/lib/date";
import type { PublicMatch } from "@/services/match.service";

interface MatchListProps {
  matches: PublicMatch[];
  /** Group cards under a date heading (ranges / multi-day result sets). */
  groupByDate?: boolean;
}

function groupMatches(matches: PublicMatch[]): Array<{ date: string; items: PublicMatch[] }> {
  const groups: Array<{ date: string; items: PublicMatch[] }> = [];

  // The service already sorts by date then time, so a simple pass preserves
  // chronological order without a second sort.
  for (const match of matches) {
    const last = groups[groups.length - 1];
    if (last && last.date === match.matchDate) {
      last.items.push(match);
    } else {
      groups.push({ date: match.matchDate, items: [match] });
    }
  }

  return groups;
}

export function MatchList({ matches, groupByDate = false }: MatchListProps) {
  const cardGrid = (items: PublicMatch[]) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((match) => (
        <MatchCard key={match.id} match={match} />
      ))}
    </div>
  );

  if (!groupByDate) return cardGrid(matches);

  return (
    <div className="space-y-9">
      {groupMatches(matches).map((group) => {
        const headingId = `date-${group.date}`;
        return (
          <section key={group.date} aria-labelledby={headingId}>
            <h3
              id={headingId}
              className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b border-border/70 pb-2 text-sm font-semibold text-foreground"
            >
              <time dateTime={group.date}>{formatDateLong(group.date)}</time>
              <span className="text-xs font-normal text-muted-foreground">
                {group.items.length} {group.items.length === 1 ? "match" : "matches"}
              </span>
            </h3>
            {cardGrid(group.items)}
          </section>
        );
      })}
    </div>
  );
}

export function EmptyMatches({ isRange }: { isRange: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-foreground">No matches found</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {isRange
          ? "Nothing is scheduled in this date range with the current filters."
          : "Nothing is scheduled for this date with the current filters."}{" "}
        Try another day or clear the filters.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Reset filters
      </Link>
    </div>
  );
}
