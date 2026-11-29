import { Skeleton } from "@/components/ui/skeleton";

/** Static, layout-matched placeholder shown while the match query resolves. */
export function ScheduleSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading matches…</span>

      <div className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
        <Skeleton className="h-4 w-24" />
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <Skeleton className="h-10 w-full max-w-xs" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3 w-5" />
              <Skeleton className="ms-auto h-5 w-3/4" />
            </div>
            <div className="mt-5 grid gap-2 border-t border-border/70 pt-4 sm:grid-cols-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-20 sm:ms-auto" />
              <Skeleton className="h-4 w-36 sm:col-span-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
