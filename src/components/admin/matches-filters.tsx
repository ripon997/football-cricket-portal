"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  buildAdminMatchesHref,
  hasAdminFilters,
  type AdminFilterState,
} from "@/lib/admin-filter-params";

const ALL_SPORTS = "__all__";
const DEBOUNCE_MS = 350;

export function AdminMatchesFilters({ filters }: { filters: AdminFilterState }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [term, setTerm] = useState(filters.q ?? "");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPushed = useRef(filters.q ?? "");

  // Reflect external URL changes (back/forward, shared link) in the input
  // without clobbering text the filter itself just pushed.
  useEffect(() => {
    const urlQ = filters.q ?? "";
    if (urlQ !== lastPushed.current) {
      lastPushed.current = urlQ;
      setTerm(urlQ);
    }
  }, [filters.q]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const navigate = (updates: Parameters<typeof buildAdminMatchesHref>[1], mode: "push" | "replace") => {
    const href = buildAdminMatchesHref(filters, updates);
    startTransition(() => {
      if (mode === "push") router.push(href);
      else router.replace(href);
    });
  };

  const onSearchChange = (value: string) => {
    setTerm(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const trimmed = value.trim();
      lastPushed.current = trimmed;
      navigate({ q: trimmed || null }, "replace");
    }, DEBOUNCE_MS);
  };

  const submitSearch = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const trimmed = term.trim();
    lastPushed.current = trimmed;
    navigate({ q: trimmed || null }, "push");
  };

  return (
    <section
      aria-labelledby="admin-filters-heading"
      className={cn(
        "rounded-2xl border border-border bg-card/60 p-4 shadow-sm transition-opacity sm:p-5",
        isPending && "opacity-70"
      )}
      aria-busy={isPending}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="admin-filters-heading"
          className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground"
        >
          Filter matches
        </h2>
        {hasAdminFilters(filters) && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() => router.push("/admin/matches")}
          >
            Clear filters
          </Button>
        )}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem_11rem]">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch();
          }}
          className="min-w-0"
        >
          <Label htmlFor="admin-search" className="mb-1.5 block text-xs text-muted-foreground">
            Search team or tournament
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="admin-search"
              name="q"
              type="search"
              value={term}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="e.g. Dhaka Riders"
              autoComplete="off"
              className="pl-9 pr-9 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {term && (
              <button
                type="button"
                onClick={() => {
                  setTerm("");
                  lastPushed.current = "";
                  if (timerRef.current) clearTimeout(timerRef.current);
                  navigate({ q: null }, "push");
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </form>

        <div className="min-w-0">
          <Label htmlFor="admin-sport" className="mb-1.5 block text-xs text-muted-foreground">
            Sport
          </Label>
          <Select
            value={filters.sport ?? ALL_SPORTS}
            onValueChange={(value) =>
              navigate({ sport: value === ALL_SPORTS ? null : value }, "push")
            }
          >
            <SelectTrigger id="admin-sport" className="w-full">
              <SelectValue placeholder="All sports" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SPORTS}>All sports</SelectItem>
              <SelectItem value="football">Football</SelectItem>
              <SelectItem value="cricket">Cricket</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0">
          <Label htmlFor="admin-date" className="mb-1.5 block text-xs text-muted-foreground">
            Match date
          </Label>
          <div className="flex gap-1">
            <Input
              id="admin-date"
              type="date"
              value={filters.date ?? ""}
              onChange={(event) =>
                navigate({ date: event.target.value || null }, "push")
              }
              className="tabular-nums"
            />
            {filters.date && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Clear date filter"
                onClick={() => navigate({ date: null }, "push")}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
