import Link from "next/link";
import { Trophy, Tv } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const LIVE_TV_LINK_CLASS =
  "flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-red-600 to-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-[filter,transform] duration-150 hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:active:scale-100 sm:min-h-10";

const LIVE_TV_LINKS = [
  { label: "Live TV 1", href: "http://172.23.17.10/" },
  { label: "Live TV 2", href: "http://172.23.171.10/" },
] as const;

/**
 * Static server component. The live TV buttons are plain external links, so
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

        <nav aria-label="Primary" className="w-full sm:w-auto">
          <ul className="flex flex-wrap items-center gap-2 text-sm sm:justify-end">
            {LIVE_TV_LINKS.map(({ label, href }) => (
              <li key={href} className="min-w-0 flex-1 sm:flex-none">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LIVE_TV_LINK_CLASS}
                >
                  <Tv className="size-4 shrink-0" aria-hidden="true" />
                  {label}
                </a>
              </li>
            ))}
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
