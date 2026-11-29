import type { Metadata } from "next";
import { connection } from "next/server";
import { CalendarClock, CircleDot, Goal, Layers } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { formatDateLong, getTodayDhaka } from "@/lib/date";
import { getMatchStats } from "@/services/stats.service";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

// Admin pages are authenticated and always request-time: never prerender them.
export const instant = false;

export default async function AdminDashboardPage() {
  // Request-time boundary: statistics must reflect the current database, never
  // a value captured while the build was running.
  await connection();
  await requireAdmin();

  const stats = await getMatchStats();
  const today = getTodayDhaka();

  const cards = [
    {
      label: "Total Matches",
      value: stats.total,
      hint: "All scheduled fixtures",
      icon: Layers,
      accent: "text-primary",
      ring: "bg-primary/10",
    },
    {
      label: "Football",
      value: stats.football,
      hint: "Football fixtures",
      icon: Goal,
      accent: "text-primary",
      ring: "bg-primary/10",
    },
    {
      label: "Cricket",
      value: stats.cricket,
      hint: "Cricket fixtures",
      icon: CircleDot,
      accent: "text-sky-400",
      ring: "bg-sky-400/10",
    },
    {
      label: "Today's Matches",
      value: stats.today,
      hint: formatDateLong(today),
      icon: CalendarClock,
      accent: "text-amber-300",
      ring: "bg-amber-300/10",
    },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A quick look at the schedule. All dates use Asia/Dhaka (BST, UTC+6).
        </p>
      </header>

      <section aria-label="Match statistics">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-border bg-card/70 p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {card.label}
                  </dt>
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      card.ring,
                      card.accent
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <dd className="mt-4 text-3xl font-bold tabular-nums tracking-tight text-foreground">
                  {card.value}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">{card.hint}</dd>
              </div>
            );
          })}
        </dl>
      </section>
    </div>
  );
}
