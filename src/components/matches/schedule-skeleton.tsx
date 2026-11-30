import { Skeleton } from "@/components/ui/skeleton";

/** Layout-matched placeholder for the compact card schedule. */
export function ScheduleSkeleton() {
  return (
    <div className="flex min-h-0 flex-col gap-2.5 lg:flex-1" aria-busy="true" aria-live="polite">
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

      <div className="grid min-h-0 gap-2.5 lg:grid-rows-[minmax(0,1fr)] lg:flex-1 lg:grid-cols-2">
        {["Cricket", "Football"].map((label) => (
          <div
            key={label}
            className="@container flex flex-col overflow-hidden rounded-xl border border-border border-t-2 border-t-border bg-card/60"
          >
            <div className="flex items-center justify-between border-b border-border/70 px-3 py-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
            <div             className="grid grid-cols-1 gap-2 p-2 @min-[560px]:grid-cols-2">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="flex h-[92px] flex-col gap-1.5 rounded-lg border border-border bg-card p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="mt-auto h-3 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
