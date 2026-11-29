"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  buildMatchHref,
  type MatchFilterState,
  type MatchSport,
} from "@/lib/match-params";

const OPTIONS: Array<{ value: MatchSport | null; label: string }> = [
  { value: null, label: "All sports" },
  { value: "football", label: "Football" },
  { value: "cricket", label: "Cricket" },
];

export function SportTabs({ filters }: { filters: MatchFilterState }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const activeValue = filters.sport ?? null;

  return (
    <div
      role="group"
      aria-label="Filter by sport"
      className={cn(
        "flex flex-wrap gap-1 rounded-lg border border-border bg-secondary/40 p-1 transition-opacity",
        isPending && "opacity-70"
      )}
    >
      {OPTIONS.map((option) => {
        const isActive = activeValue === option.value;
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={isActive}
            aria-current={isActive ? "true" : undefined}
            onClick={() => {
              startTransition(() => {
                router.push(buildMatchHref(filters, { sport: option.value }));
              });
            }}
            className={cn(
              "flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
