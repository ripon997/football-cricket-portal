"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { buildMatchHref, type MatchFilterState } from "@/lib/match-params";

const DEBOUNCE_MS = 350;

interface TeamSearchProps {
  filters: MatchFilterState;
  /** Optional hook (e.g. close the mobile filters popover) after navigating. */
  onAfterNavigate?: () => void;
}

/**
 * Debounced team/tournament search (`q`).
 *
 * The input is uncontrolled on purpose: the URL is the source of truth, so a
 * late navigation can never overwrite what the user is still typing. External
 * URL changes (back/forward, shared links) are written back into the DOM node
 * via a ref instead of copied into React state.
 */
export function TeamSearch({ filters, onAfterNavigate }: TeamSearchProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filtersRef = useRef(filters);
  const onAfterNavigateRef = useRef(onAfterNavigate);
  const urlQ = filters.q ?? "";
  const [hasText, setHasText] = useState(urlQ.length > 0);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    onAfterNavigateRef.current = onAfterNavigate;
  }, [onAfterNavigate]);

  // Reflect external URL changes without touching state during render.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (document.activeElement !== input && input.value !== urlQ) {
      input.value = urlQ;
      setHasText(urlQ.length > 0);
    }
  }, [urlQ]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const navigate = (term: string, mode: "push" | "replace", force = false) => {
    const next = term.trim();
    // Skip redundant debounced navigations, but never skip an explicit action
    // (submit/clear) whose URL may not have committed its props yet.
    if (!force && next === (filtersRef.current.q ?? "")) return;
    startTransition(() => {
      const href = buildMatchHref(filtersRef.current, { q: next || null });
      if (mode === "push") router.push(href);
      else router.replace(href);
    });
    onAfterNavigateRef.current?.();
  };

  const schedule = (term: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => navigate(term, "replace"), DEBOUNCE_MS);
  };

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (inputRef.current) inputRef.current.value = "";
    setHasText(false);
    navigate("", "push", true);
  };

  return (
    <div className="min-w-0">
      <Label htmlFor="team-search" className="sr-only">
        Team search
      </Label>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (timerRef.current) clearTimeout(timerRef.current);
          navigate(inputRef.current?.value ?? "", "push", true);
        }}
        className="relative"
      >
        <Search
          className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          id="team-search"
          name="q"
          type="search"
          defaultValue={urlQ}
          onChange={(event) => {
            setHasText(event.currentTarget.value.length > 0);
            schedule(event.currentTarget.value);
          }}
          placeholder="Team, venue or tournament"
          autoComplete="off"
          className={cn(
            "h-8 w-full min-w-0 pl-7 pr-7 text-xs sm:w-48 [&::-webkit-search-cancel-button]:appearance-none",
            isPending && "opacity-70"
          )}
          aria-busy={isPending}
        />
        {hasText && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear team search"
            className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </form>
    </div>
  );
}
