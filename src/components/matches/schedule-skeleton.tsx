import { Skeleton } from "@/components/ui/skeleton";

/** Layout-matched placeholder for the compact card schedule. */
export function ScheduleSkeleton() {
  return (
    <div className="flex min-h-0 flex-col gap-2 lg:flex-1" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading matches…</span>

      <div className="rounded-xl border border-border bg-card/70 px-2 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="ms-auto h-8 w-24 lg:hidden" />
          <Skeleton className="hidden h-8 w-64 lg:block" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-0.5">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-20" />
      </div>

      <div className="grid min-h-0 gap-2 lg:grid-rows-[minmax(0,1fr)] lg:flex-1 lg:grid-cols-2">
        {["Cricket", "Football"].map((label) => (
          <div
            key={label}
            className="@container flex flex-col lg:min-h-0 lg:flex-1"
          >
            <div className="flex items-center gap-3 px-1 pb-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-px flex-1 rounded-none" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
            <div className="grid grid-cols-1 gap-2.5 px-1 py-1 @min-[648px]:grid-cols-2">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="flex h-[132px] flex-col gap-3 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm shadow-slate-900/10 dark:border-white/20 dark:bg-zinc-900 dark:shadow-black/40"
                >
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="ms-auto h-5 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="mt-auto h-4 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
