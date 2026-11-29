import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildPageHref, type MatchFilterState } from "@/lib/match-params";

interface PaginationProps {
  filters: MatchFilterState;
  page: number;
  totalPages: number;
}

const baseItem =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2.5 text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const idleItem = "border-border text-muted-foreground hover:bg-accent hover:text-foreground";
const activeItem = "border-primary bg-primary text-primary-foreground";
const disabledItem =
  "border-border/60 text-muted-foreground/40 pointer-events-none select-none";

/** Page numbers with first/last and single-gap ellipses, e.g. 1 … 4 5 6 … 20. */
function pageWindow(page: number, totalPages: number): Array<number | "gap"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages, page]);
  for (const offset of [-1, 1]) {
    const candidate = page + offset;
    if (candidate > 1 && candidate < totalPages) pages.add(candidate);
  }
  if (page <= 3) [2, 3, 4].forEach((value) => pages.add(value));
  if (page >= totalPages - 2) {
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((value) => pages.add(value));
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const withGaps: Array<number | "gap"> = [];
  sorted.forEach((value, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && value - previous > 1) withGaps.push("gap");
    withGaps.push(value);
  });
  return withGaps;
}

export function Pagination({ filters, page, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;

  const previousPage = Math.max(page - 1, 1);
  const nextPage = Math.min(page + 1, totalPages);
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {totalPages}
      </p>

      <ul className="flex flex-wrap items-center gap-1">
        <li>
          {hasPrevious ? (
            <Link
              href={buildPageHref(filters, previousPage)}
              rel="prev"
              aria-label="Previous page"
              className={cn(baseItem, idleItem)}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only sm:ms-1">Prev</span>
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(baseItem, disabledItem)}>
              <ChevronLeft className="size-4" />
            </span>
          )}
        </li>

        {pageWindow(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <li
              key={`gap-${index}`}
              aria-hidden="true"
              className="px-1 text-sm text-muted-foreground"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={buildPageHref(filters, item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={cn(baseItem, item === page ? activeItem : idleItem)}
              >
                {item}
              </Link>
            </li>
          )
        )}

        <li>
          {hasNext ? (
            <Link
              href={buildPageHref(filters, nextPage)}
              rel="next"
              aria-label="Next page"
              className={cn(baseItem, idleItem)}
            >
              <span className="sr-only sm:not-sr-only sm:me-1">Next</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(baseItem, disabledItem)}>
              <ChevronRight className="size-4" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
