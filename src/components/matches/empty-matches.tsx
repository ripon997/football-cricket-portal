import Link from "next/link";
import { SearchX } from "lucide-react";

/** Shown when the current filters return no fixtures for either sport. */
export function EmptyMatches({ isRange }: { isRange: boolean }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center">
      <span className="mx-auto grid size-10 place-items-center rounded-full bg-secondary text-muted-foreground">
        <SearchX className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-base font-semibold text-foreground">No matches found</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {isRange
          ? "Nothing is scheduled in this date range with the current filters."
          : "Nothing is scheduled for this date with the current filters."}{" "}
        Try another day or clear the filters.
      </p>
      <Link
        href="/"
        className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Reset filters
      </Link>
    </div>
  );
}
