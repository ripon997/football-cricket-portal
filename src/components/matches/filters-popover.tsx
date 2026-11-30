"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { DateRangeSelector } from "@/components/matches/date-range-selector";
import { TournamentFilter } from "@/components/matches/tournament-filter";
import { TeamSearch } from "@/components/matches/team-search";
import type { MatchFilterState } from "@/lib/match-params";

interface FiltersPopoverProps {
  filters: MatchFilterState;
  tournaments: string[];
}

/**
 * Mobile/tablet drawer for the secondary filters. Range, tournament and search
 * live here below the lg breakpoint; the sport tabs and date navigation stay
 * directly in the control bar.
 */
export function FiltersPopover({ filters, tournaments }: FiltersPopoverProps) {
  const [open, setOpen] = useState(false);
  const activeCount =
    (filters.mode === "range" ? 1 : 0) +
    (filters.tournament ? 1 : 0) +
    (filters.q ? 1 : 0);

  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={activeCount > 0 ? "secondary" : "outline"}
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs"
        >
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          Filters
          {activeCount > 0 && (
            <span className="grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {activeCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(21rem,calc(100vw-1.5rem))] space-y-4 p-3"
      >
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Date range
          </p>
          <DateRangeSelector
            key={`${filters.mode}:${filters.from ?? ""}:${filters.to ?? ""}`}
            filters={filters}
            onAfterNavigate={close}
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Tournament
          </p>
          <TournamentFilter
            filters={filters}
            tournaments={tournaments}
            onAfterNavigate={close}
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Team search
          </p>
          <TeamSearch filters={filters} onAfterNavigate={close} />
        </div>
      </PopoverContent>
    </Popover>
  );
}
