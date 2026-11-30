"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { buildMatchHref, type MatchFilterState } from "@/lib/match-params";

const ALL_TOURNAMENTS = "__all__";

interface TournamentFilterProps {
  filters: MatchFilterState;
  tournaments: string[];
  /** Optional hook (e.g. close the mobile filters popover) after navigating. */
  onAfterNavigate?: () => void;
}

export function TournamentFilter({
  filters,
  tournaments,
  onAfterNavigate,
}: TournamentFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="min-w-0">
      <Label htmlFor="tournament-filter" className="sr-only">
        Tournament
      </Label>
      <Select
        value={filters.tournament ?? ALL_TOURNAMENTS}
        onValueChange={(value) => {
          startTransition(() => {
            router.push(
              buildMatchHref(filters, {
                tournament: value === ALL_TOURNAMENTS ? null : value,
              })
            );
            onAfterNavigate?.();
          });
        }}
      >
        <SelectTrigger
          id="tournament-filter"
          className={cn(
            "h-8 w-full min-w-0 gap-1 border-border bg-transparent px-2 text-xs sm:w-40",
            isPending && "opacity-70"
          )}
          aria-busy={isPending}
        >
          <SelectValue placeholder="All tournaments" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TOURNAMENTS}>All tournaments</SelectItem>
          {tournaments.map((tournament) => (
            <SelectItem key={tournament} value={tournament}>
              {tournament}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
