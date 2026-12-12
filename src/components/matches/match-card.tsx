import { MapPin } from "lucide-react";
import { VoltageBadge } from "@/components/voltage-badge";
import {
  formatDateShort,
  formatDayMonth,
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
 *
 * The surface stays neutral in every state. High-voltage fixtures get a thin
 * left accent rail and a faint warm tint only, never a full coloured card.
 */
export function MatchCard({ match, view, currentDate }: MatchCardProps) {
  const isCricket = match.sport === "cricket";
  const isTest = isCricket && match.cricketFormat === "Test";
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
      aria-label={`${match.homeTeam} versus ${match.awayTeam}`}
      className={cn(
        "relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl border border-slate-300 bg-white p-4 shadow-sm shadow-slate-900/10 sm:p-5",
        "transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        "dark:border-white/20 dark:bg-zinc-900 dark:shadow-black/40 dark:hover:border-white/30",
        match.voltage === "high" && "match-card-high"
      )}
    >
      <div className="flex min-h-7 min-w-0 items-center gap-2">
        <time
          dateTime={`${match.matchDate}T${match.matchTime}:00+06:00`}
          className="shrink-0 rounded-md bg-muted px-2 py-1 text-[11px] font-semibold leading-none tabular-nums text-secondary-foreground"
        >
          {formatTime12h(match.matchTime)}
        </time>
        <VoltageBadge voltage={match.voltage} />
        <span
          className="ms-auto min-w-0 truncate rounded-full bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground"
          title={match.tournament}
        >
          {match.tournament}
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 sm:gap-x-3">
        <span
          className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground sm:text-lg"
          title={match.homeTeam}
        >
          {match.homeTeam}
        </span>
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          VS
        </span>
        <span
          className="min-w-0 truncate text-right text-base font-semibold tracking-tight text-foreground sm:text-lg"
          title={match.awayTeam}
        >
          {match.awayTeam}
        </span>
      </div>

      {(dateLabel || dayLabel) && (
        <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {dateLabel && (
            <time dateTime={match.matchDate} className="truncate">
              {dateLabel}
            </time>
          )}
          {dateLabel && dayLabel && <span aria-hidden="true">·</span>}
          {dayLabel && <span className="shrink-0">{dayLabel}</span>}
        </p>
      )}

      {!isTest && (
        <p className="flex min-w-0 items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <span
            className="min-w-0 flex-1 truncate"
            title={match.description || undefined}
          >
            {match.description}
          </span>
          <time
            dateTime={match.matchDate}
            className="shrink-0 whitespace-nowrap tabular-nums"
          >
            {formatDayMonth(match.matchDate)}
          </time>
        </p>
      )}

      <div className="mt-auto flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:text-sm">
        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="sr-only">Venue:</span>
        <span className="min-w-0 flex-1 truncate" title={match.venue}>
          {match.venue}
        </span>
        {isCricket && match.cricketFormat && (
          <span className="shrink-0 rounded-md border border-border/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {match.cricketFormat}
          </span>
        )}
      </div>
    </article>
  );
}
