import Link from "next/link";
import { Clock } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border/80 bg-card/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold text-foreground">Matchday Dhaka</p>
          <p className="mt-1 max-w-md">
            Football and cricket fixtures in one schedule — no scores, no
            results, just when and where to watch.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <p className="inline-flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden="true" />
            All times in Asia/Dhaka (BST, UTC+6)
          </p>
          <Link
            href="/"
            className="rounded-md underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Back to today&apos;s matches
          </Link>
        </div>
      </div>
    </footer>
  );
}
