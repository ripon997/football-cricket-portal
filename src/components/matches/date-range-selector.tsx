"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { buildMatchHref, type MatchFilterState } from "@/lib/match-params";

interface DateRangeSelectorProps {
  filters: MatchFilterState;
  /** Optional hook (e.g. close the mobile filters popover) after navigating. */
  onAfterNavigate?: () => void;
}

/**
 * Compact custom range control (from/to plus apply/clear).
 *
 * from/to are plain "YYYY-MM-DD" strings; the browser date input never converts
 * them to timestamps, and the comparison is a string comparison. The parent
 * remounts this component when the URL range changes, so the inputs always
 * start from the URL without an effect copying props into state.
 */
export function DateRangeSelector({
  filters,
  onAfterNavigate,
}: DateRangeSelectorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [from, setFrom] = useState(filters.mode === "range" ? filters.from ?? "" : "");
  const [to, setTo] = useState(filters.mode === "range" ? filters.to ?? "" : "");

  const invalidRange = Boolean(from && to && from > to);
  const canApply = Boolean(from || to) && !invalidRange;
  const isActive = filters.mode === "range";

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
    onAfterNavigate?.();
  };

  const clearRange = () => {
    startTransition(() => {
      router.push(buildMatchHref(filters, { from: null, to: null }));
    });
    onAfterNavigate?.();
  };

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1">
        <Label htmlFor="range-from" className="sr-only">
          Range start
        </Label>
        <Input
          id="range-from"
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => setFrom(event.target.value)}
          aria-invalid={invalidRange || undefined}
          aria-describedby={invalidRange ? "range-error" : undefined}
          aria-label="Range start date"
          className="h-8 w-[8.75rem] px-1.5 text-xs tabular-nums"
        />
        <span className="text-xs text-muted-foreground" aria-hidden="true">
          –
        </span>
        <Label htmlFor="range-to" className="sr-only">
          Range end
        </Label>
        <Input
          id="range-to"
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => setTo(event.target.value)}
          aria-invalid={invalidRange || undefined}
          aria-describedby={invalidRange ? "range-error" : undefined}
          aria-label="Range end date"
          className="h-8 w-[8.75rem] px-1.5 text-xs tabular-nums"
        />
        <Button
          type="button"
          variant={isActive ? "secondary" : "ghost"}
          size="icon"
          className="size-8 shrink-0"
          onClick={applyRange}
          disabled={!canApply}
          aria-label="Apply date range"
        >
          <Check aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          onClick={clearRange}
          disabled={!isActive && !from && !to}
          aria-label="Clear date range"
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      {invalidRange && (
        <p id="range-error" role="alert" className="mt-1 text-[11px] text-destructive">
          Start date must be on or before the end date.
        </p>
      )}
      <span className={cn("sr-only", isPending && "opacity-70")} aria-busy={isPending} />
    </div>
  );
}
