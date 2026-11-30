import Link from "next/link";
import { Clock } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/80 bg-card/40">
      <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-1.5 px-3 py-2.5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold text-foreground">Link3 Technologies Ltd</span>
          <span aria-hidden="true">·</span>
          <span>Football &amp; cricket fixtures, no scores or results.</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:justify-end">
          <p className="inline-flex items-center gap-1">
            <Clock className="size-3" aria-hidden="true" />
            Asia/Dhaka (BST, UTC+6)
          </p>
          <Link
            href="/"
            className="rounded-md underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Today&apos;s matches
          </Link>
        </div>
      </div>
    </footer>
  );
}
