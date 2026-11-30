"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateLong, formatDateShort, shiftMonth } from "@/lib/date";

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toDateString(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface CalendarPopoverProps {
  value: string; // YYYY-MM-DD
  today: string; // YYYY-MM-DD
  onChange: (date: string) => void;
}

/**
 * Month calendar for a plain "YYYY-MM-DD" string.
 *
 * All arithmetic uses integer year/month/day values (via Date.UTC only to ask
 * for weekday/length of a month), so nothing is ever parsed as a timestamp and
 * no timezone can shift the selected day.
 */
export function CalendarPopover({ value, today, onChange }: CalendarPopoverProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const [year, month] = value.split("-").map(Number);
    return { year, month };
  });

  const firstWeekday = new Date(Date.UTC(view.year, view.month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.year, view.month, 0)).getUTCDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // Re-sync the visible month to the selected date on every open.
        if (next) {
          const [year, month] = value.split("-").map(Number);
          setView({ year, month });
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-8 gap-1.5 px-2 text-xs font-medium tabular-nums"
          aria-label={`Choose date, currently ${formatDateLong(value)}`}
        >
          <CalendarDays className="size-3.5 text-muted-foreground" aria-hidden="true" />
          {formatDateShort(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[19.5rem] p-3">
        <div className="flex items-center justify-between gap-2 pb-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Previous month"
            onClick={() => setView(shiftMonth(view.year, view.month, -1))}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <p className="text-sm font-semibold" aria-live="polite">
            {MONTH_LABELS[view.month - 1]} {view.year}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Next month"
            onClick={() => setView(shiftMonth(view.year, view.month, 1))}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>

        <div
          aria-hidden="true"
          className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
        >
          {WEEKDAY_LABELS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, index) => {
            if (day === null) {
              return <span key={`blank-${index}`} aria-hidden="true" />;
            }
            const dateStr = toDateString(view.year, view.month, day);
            const isSelected = dateStr === value;
            const isToday = dateStr === today;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => {
                  onChange(dateStr);
                  setOpen(false);
                }}
                aria-label={formatDateLong(dateStr)}
                aria-current={isSelected ? "date" : undefined}
                className={cn(
                  "size-8 rounded-md text-sm tabular-nums transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isToday && !isSelected && "border border-primary/50 text-primary",
                  isSelected &&
                    "bg-primary font-semibold text-primary-foreground hover:bg-primary"
                )}
              >
                {day}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
