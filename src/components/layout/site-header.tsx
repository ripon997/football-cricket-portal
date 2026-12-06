import Link from "next/link";
import { Trophy } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

/**
 * Static server component. Links point at the homepage with a sport filter, so
 * nothing here depends on the current request or on the date.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex w-full max-w-[110rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-3 py-2 sm:px-5">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground transition-transform duration-200 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:rotate-0">
            <Trophy className="size-4" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Matchday
            </span>
            <span
              className="block max-w-[11rem] truncate text-[11px] text-muted-foreground"
              title="Football & Cricket fixtures"
            >
              Football &amp; Cricket fixtures
            </span>
          </span>
        </Link>

        <nav aria-label="Primary">
          <ul className="flex flex-wrap items-center gap-1 text-sm">
            <li>
              <Link
                href="/"
                className="rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Schedule
              </Link>
            </li>
            <li>
              <Link
                href="/?sport=football"
                className="rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Football
              </Link>
            </li>
            <li>
              <Link
                href="/?sport=cricket"
                className="rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Cricket
              </Link>
            </li>
            <li className="hidden ps-1 sm:block">
              <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                Dhaka · BST (UTC+6)
              </span>
            </li>
            <li className="ps-1">
              <ThemeToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
