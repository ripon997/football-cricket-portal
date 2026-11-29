"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Admin list error state. Only a fixed message is rendered: the thrown error
 * may contain connection details or driver internals, so it is logged and never
 * displayed.
 */
export default function AdminMatchesError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Admin matches page error:", error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-border bg-card/60 px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/15 text-destructive">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-lg font-semibold text-foreground">
        Could not load matches
      </h1>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        The schedule could not be fetched right now. Try again, or come back in a
        moment.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
