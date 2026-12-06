import { MapPin } from "lucide-react";
import { VoltageBadge } from "@/components/voltage-badge";
import {
  formatDateShort,
  formatDayOfSpan,
  formatMatchDateRange,
  formatTime12h,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import type { PublicMatch } from "@/services/match.service";

interface MatchCardProps {
  match: PublicMatch;
  view: "date" | "range";
  /** Selected single date (only used for the neutral "Day X of Y" hint). */
  currentDate: string;
}

/**
 * One compact fixture card: time + tournament, the two teams as the focal
 * point, then venue, either a date hint (range view / multi-day) and the
 * cricket format. Schedule information only — no scores, status or logos.
 */
export function MatchCard({ match, view, currentDate }: MatchCardProps) {
  const isCricket = match.sport === "cricket";
  const isMultiDay = Boolean(match.endDate && match.endDate !== match.matchDate);

  const dayLabel =
    view === "date"
      ? formatDayOfSpan(match.matchDate, match.endDate, currentDate)
      : null;

  // Single-date view only needs a date for multi-day fixtures (a 5-day Test
  // sits in the list on every covered day); range view needs one on every card
  // so the schedule's date stays clear.
  const rangeLabel = isMultiDay
    ? formatMatchDateRange(match.matchDate, match.endDate)
    : null;
  const dateLabel =
    view === "range"
      ? rangeLabel ?? formatDateShort(match.matchDate)
      : rangeLabel;

  return (
    <article
      className={cn(
        "flex h-full flex-col gap-1 rounded-lg border border-border border-l-2 bg-card p-2.5",
        "transition-colors duration-150 hover:bg-accent/30 motion-reduce:transition-none",
        isCricket
          ? "border-l-cricket hover:border-cricket/50"
          : "border-l-football hover:border-football/50",
        match.voltage === "high" && "match-card-high",
        match.voltage === "low" && "match-card-low"
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <time
          dateTime={`${match.matchDate}T${match.matchTime}:00+06:00`}
          className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-bold leading-5 tabular-nums text-secondary-foreground"
        >
          {formatTime12h(match.matchTime)}
        </time>
        <VoltageBadge voltage={match.voltage} />
        <span
          className="ms-auto min-w-0 truncate rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
          title={match.tournament}
        >
          {match.tournament}
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1.5">
        <span
          className="line-clamp-2 min-w-0 text-[13px] font-bold leading-snug text-foreground"
          title={match.homeTeam}
        >
          {match.homeTeam}
        </span>
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          vs
        </span>
        <span
          className="line-clamp-2 min-w-0 text-right text-[13px] font-bold leading-snug text-foreground"
          title={match.awayTeam}
        >
          {match.awayTeam}
        </span>
      </div>

      {(dateLabel || dayLabel) && (
        <p className="flex min-w-0 items-center gap-1 text-[10px] font-medium text-muted-foreground">
          {dateLabel && (
            <time dateTime={match.matchDate} className="truncate">
              {dateLabel}
            </time>
          )}
          {dateLabel && dayLabel && <span aria-hidden="true">·</span>}
          {dayLabel && <span className="shrink-0">{dayLabel}</span>}
        </p>
      )}

      <div className="mt-auto flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
        <MapPin className="size-3 shrink-0" aria-hidden="true" />
        <span className="sr-only">Venue:</span>
        <span className="min-w-0 flex-1 truncate" title={match.venue}>
          {match.venue}
        </span>
        {isCricket && match.cricketFormat && (
          <span className="shrink-0 rounded border border-cricket/40 bg-cricket/10 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-cricket">
            {match.cricketFormat}
          </span>
        )}
      </div>
    </article>
  );
}
