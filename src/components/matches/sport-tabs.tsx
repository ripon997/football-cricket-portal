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
  { value: null, label: "All" },
  { value: "cricket", label: "Cricket" },
  { value: "football", label: "Football" },
];

/** Sport tabs; the active tab is reflected in the `sport` URL param. */
export function SportTabs({ filters }: { filters: MatchFilterState }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const activeValue = filters.sport ?? null;

  return (
    <div
      role="group"
      aria-label="Filter by sport"
      className={cn(
        "flex shrink-0 gap-0.5 rounded-lg border border-border bg-secondary/50 p-0.5 transition-opacity",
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
              "rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
