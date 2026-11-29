import { Skeleton } from "@/components/ui/skeleton";

export default function AdminMatchesLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading matches…</span>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="h-10 w-28" />
      </div>

      <div className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
        <Skeleton className="h-3 w-24" />
        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem_11rem]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card/60 p-4">
        <div className="space-y-3">
          <Skeleton className="h-8 w-full" />
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
