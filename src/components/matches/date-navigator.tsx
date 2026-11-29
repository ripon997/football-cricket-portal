"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addDays, formatDateLong, formatDateRange } from "@/lib/date";
import { buildMatchHref, type MatchFilterState } from "@/lib/match-params";
import { CalendarPopover } from "@/components/matches/calendar-popover";

interface DateNavigatorProps {
  filters: MatchFilterState;
  today: string;
  tomorrow: string;
}

export function DateNavigator({ filters, today, tomorrow }: DateNavigatorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Any single-date action leaves range mode (from/to are cleared).
  const goToDate = (date: string) => {
    startTransition(() => {
      router.push(buildMatchHref(filters, { date, from: null, to: null }));
    });
  };

  const isRange = filters.mode === "range";
  const isToday = !isRange && filters.date === today;
  const isTomorrow = !isRange && filters.date === tomorrow;

  return (
    <div>
      <div
        className={cn(
          "flex flex-wrap items-center gap-2 transition-opacity",
          isPending && "opacity-70"
        )}
        aria-busy={isPending}
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Previous day, ${formatDateLong(addDays(filters.date, -1))}`}
          onClick={() => goToDate(addDays(filters.date, -1))}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>

        <CalendarPopover value={filters.date} today={today} onChange={goToDate} />

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Next day, ${formatDateLong(addDays(filters.date, 1))}`}
          onClick={() => goToDate(addDays(filters.date, 1))}
        >
          <ChevronRight aria-hidden="true" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant={isToday ? "secondary" : "outline"}
          aria-current={isToday ? "date" : undefined}
          onClick={() => goToDate(today)}
        >
          Today
        </Button>
        <Button
          type="button"
          size="sm"
          variant={isTomorrow ? "secondary" : "outline"}
          aria-current={isTomorrow ? "date" : undefined}
          onClick={() => goToDate(tomorrow)}
        >
          Tomorrow
        </Button>
      </div>

      <div
        className={cn(
          "mt-3 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm",
          isRange
            ? "border-border/70 bg-secondary/40 text-muted-foreground"
            : "border-primary/40 bg-primary/10 text-foreground"
        )}
        aria-live="polite"
      >
        <CalendarDays
          className={cn("size-4 shrink-0", isRange ? "text-muted-foreground" : "text-primary")}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold uppercase tracking-[0.16em]">
          {isRange ? "Range" : "Selected"}
        </span>
        {isRange ? (
          <span className="font-medium text-muted-foreground">
            {formatDateRange(filters.from, filters.to) || "Any date"}
          </span>
        ) : (
          <time
            dateTime={filters.date}
            aria-current="date"
            className="font-medium text-foreground"
          >
            {formatDateLong(filters.date)}
          </time>
        )}
        {isToday && (
          <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[11px] font-semibold text-primary">
            Today
          </span>
        )}
        {isTomorrow && (
          <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[11px] font-semibold text-primary">
            Tomorrow
          </span>
        )}
      </div>

      {isRange && (
        <p className="mt-2 text-xs text-muted-foreground">
          A date range is active, so the single date above is not applied. Pick a
          day or Today/Tomorrow to switch back to a single date.
        </p>
      )}
    </div>
  );
}
