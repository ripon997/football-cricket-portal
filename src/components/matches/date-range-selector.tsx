"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { buildMatchHref, type MatchFilterState } from "@/lib/match-params";

interface DateRangeSelectorProps {
  filters: MatchFilterState;
}

/** from/to are plain "YYYY-MM-DD" strings; the browser date input never
 * converts them to timestamps, and the comparison is a string comparison.
 *
 * FilterBar remounts this component when the URL's range changes, so the
 * inputs always start from the URL (back/forward buttons, shared links) without
 * an effect that copies props into state.
 */
export function DateRangeSelector({ filters }: DateRangeSelectorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [from, setFrom] = useState(filters.mode === "range" ? filters.from ?? "" : "");
  const [to, setTo] = useState(filters.mode === "range" ? filters.to ?? "" : "");

  const invalidRange = Boolean(from && to && from > to);
  const canApply = Boolean(from || to) && !invalidRange;

  const applyRange = () => {
    if (!canApply) return;
    startTransition(() => {
      router.push(
        buildMatchHref(filters, {
          date: null,
          from: from || null,
          to: to || null,
        })
      );
    });
  };

  const clearRange = () => {
    startTransition(() => {
      router.push(buildMatchHref(filters, { from: null, to: null }));
    });
  };

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Date range
        {filters.mode === "range" && (
          <span className="ms-2 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] normal-case tracking-normal text-primary">
            Active
          </span>
        )}
      </p>

      <div className="grid grid-cols-2 items-end gap-2 lg:flex lg:flex-wrap">
        <div className="min-w-0 lg:flex-1">
          <Label htmlFor="range-from" className="mb-1 block text-xs text-muted-foreground">
            From
          </Label>
          <Input
            id="range-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
            aria-invalid={invalidRange || undefined}
            aria-describedby={invalidRange ? "range-error" : undefined}
            className="tabular-nums"
          />
        </div>
        <div className="min-w-0 lg:flex-1">
          <Label htmlFor="range-to" className="mb-1 block text-xs text-muted-foreground">
            To
          </Label>
          <Input
            id="range-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
            aria-invalid={invalidRange || undefined}
            aria-describedby={invalidRange ? "range-error" : undefined}
            className="tabular-nums"
          />
        </div>
        <div className="col-span-2 flex gap-2 lg:col-span-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className={cn("flex-1 lg:mb-0.5 lg:flex-none", isPending && "opacity-70")}
            onClick={applyRange}
            disabled={!canApply}
          >
            Apply
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="flex-1 lg:mb-0.5 lg:flex-none"
            onClick={clearRange}
            disabled={filters.mode !== "range" && !from && !to}
          >
            Clear
          </Button>
        </div>
      </div>

      {invalidRange ? (
        <p id="range-error" role="alert" className="mt-1.5 text-xs text-destructive">
          The start date must be on or before the end date.
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-muted-foreground">
          {filters.mode === "range"
            ? "Range is overriding the single date."
            : "Setting a range overrides the single date."}
        </p>
      )}
    </div>
  );
}
