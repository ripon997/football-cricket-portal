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
}

export function TournamentFilter({ filters, tournaments }: TournamentFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="min-w-0">
      <Label
        htmlFor="tournament-filter"
        className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground"
      >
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
          });
        }}
      >
        <SelectTrigger
          id="tournament-filter"
          className={cn("w-full", isPending && "opacity-70")}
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
