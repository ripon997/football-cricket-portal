import { CalendarDays, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateMedium, formatTime12h } from "@/lib/date";
import type { PublicMatch } from "@/services/match.service";
import { cn } from "@/lib/utils";

interface MatchCardProps {
  match: PublicMatch;
  className?: string;
}

/**
 * One fixture. Football and cricket share the same structure; only cricket
 * renders a format badge. There is no link: match details pages do not exist.
 */
export function MatchCard({ match, className }: MatchCardProps) {
  const isCricket = match.sport === "cricket";

  return (
    <article
      aria-label={`${match.homeTeam} versus ${match.awayTeam}, ${match.tournament}`}
      className={cn(
        "reveal flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 motion-reduce:animate-none",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-2.5 py-1 font-medium text-secondary-foreground">
          <span
            className={cn(
              "size-1.5 rounded-full",
              isCricket ? "bg-sky-400" : "bg-primary"
            )}
            aria-hidden="true"
          />
          {isCricket ? "Cricket" : "Football"}
        </span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {match.tournament}
        </span>
        {isCricket && match.cricketFormat && (
          <Badge
            variant="outline"
            className="border-primary/40 text-[11px] font-semibold text-primary"
          >
            {match.cricketFormat}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <p className="min-w-0 break-words text-base font-semibold leading-snug text-foreground sm:text-lg">
          <span className="block text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Home
          </span>
          {match.homeTeam}
        </p>
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          vs
        </span>
        <p className="min-w-0 break-words text-right text-base font-semibold leading-snug text-foreground sm:text-lg">
          <span className="block text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Away
          </span>
          {match.awayTeam}
        </p>
      </div>

      <dl className="mt-auto grid gap-2 border-t border-border/70 pt-4 text-sm text-muted-foreground sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 shrink-0 text-primary/80" aria-hidden="true" />
          <dt className="sr-only">Date</dt>
          <dd>
            <time dateTime={match.matchDate}>{formatDateMedium(match.matchDate)}</time>
          </dd>
        </div>
        <div className="flex items-center gap-2 sm:justify-end">
          <Clock className="size-4 shrink-0 text-primary/80" aria-hidden="true" />
          <dt className="sr-only">Time</dt>
          <dd className="tabular-nums">
            <time dateTime={`${match.matchDate}T${match.matchTime}:00+06:00`}>
              {formatTime12h(match.matchTime)}
            </time>
            <span className="ms-1.5 text-xs text-muted-foreground/80">BST</span>
          </dd>
        </div>
        <div className="flex items-center gap-2 sm:col-span-2">
          <MapPin className="size-4 shrink-0 text-primary/80" aria-hidden="true" />
          <dt className="sr-only">Venue</dt>
          <dd className="min-w-0 break-words">{match.venue}</dd>
        </div>
      </dl>
    </article>
  );
}
