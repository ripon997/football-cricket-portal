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

/**
 * Compact date navigation: previous / date picker / next, plus Today and
 * Tomorrow shortcuts. The picker button itself shows the selected date, so the
 * date is displayed exactly once per view.
 */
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
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-1 transition-opacity",
        isPending && "opacity-70"
      )}
      aria-busy={isPending}
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8"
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
        className="size-8"
        aria-label={`Next day, ${formatDateLong(addDays(filters.date, 1))}`}
        onClick={() => goToDate(addDays(filters.date, 1))}
      >
        <ChevronRight aria-hidden="true" />
      </Button>

      <Button
        type="button"
        size="sm"
        variant={isToday ? "secondary" : "ghost"}
        className="h-8 px-2.5 text-xs"
        aria-current={isToday ? "date" : undefined}
        onClick={() => goToDate(today)}
      >
        Today
      </Button>
      <Button
        type="button"
        size="sm"
        variant={isTomorrow ? "secondary" : "ghost"}
        className="h-8 px-2.5 text-xs"
        aria-current={isTomorrow ? "date" : undefined}
        onClick={() => goToDate(tomorrow)}
      >
        Tomorrow
      </Button>

      <span className="sr-only" aria-live="polite">
        {isRange
          ? `Date range ${formatDateRange(filters.from, filters.to) || "any date"}`
          : `Showing ${formatDateLong(filters.date)}`}
      </span>

      {isRange && (
        <span className="hidden items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[11px] font-medium text-secondary-foreground md:inline-flex">
          <CalendarDays className="size-3" aria-hidden="true" />
          {formatDateRange(filters.from, filters.to) || "Any date"}
        </span>
      )}
    </div>
  );
}
