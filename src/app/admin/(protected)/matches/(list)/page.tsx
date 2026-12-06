import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Plus,
  SearchX,
  Goal,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { formatMatchDateRange, formatTime12h } from "@/lib/date";
import {
  buildAdminMatchesHref,
  hasAdminFilters,
  parseAdminFilters,
} from "@/lib/admin-filter-params";
import { listMatches } from "@/services/match.service";
import { AdminMatchesFilters } from "@/components/admin/matches-filters";
import { AdminMatchActions } from "@/components/admin/match-actions";
import { VoltageBadge } from "@/components/voltage-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Manage Matches" };

export const instant = false;

export default async function AdminMatchesPage({
  searchParams,
}: PageProps<"/admin/matches">) {
  await connection();
  await requireAdmin();

  const raw = await searchParams;
  const filters = parseAdminFilters(raw);

  const result = await listMatches(
    { sport: filters.sport, date: filters.date, search: filters.q },
    filters.page,
    filters.limit
  );

  const filtered = hasAdminFilters(filters);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Manage Matches
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {result.total === 0
              ? "No fixtures found"
              : `${result.total} ${result.total === 1 ? "fixture" : "fixtures"}${filtered ? " matching your filters" : " in total"}`}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/matches/new">
            <Plus className="size-4" aria-hidden="true" />
            Add Match
          </Link>
        </Button>
      </header>

      <AdminMatchesFilters filters={filters} />

      {result.data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
            <SearchX className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            {filtered ? "No matches match your filters" : "No matches yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            {filtered
              ? "Try a different search, sport or date — or clear the filters to see every fixture."
              : "Add the first fixture to start building the schedule."}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {filtered && (
              <Button asChild variant="outline">
                <Link href="/admin/matches">Clear filters</Link>
              </Button>
            )}
            <Button asChild>
              <Link href="/admin/matches/new">
                <Plus className="size-4" aria-hidden="true" />
                Add Match
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card/60">
          <Table className="min-w-[60rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-28">Sport</TableHead>
                <TableHead className="min-w-56">Match</TableHead>
                <TableHead className="min-w-40">Tournament</TableHead>
                <TableHead className="w-36">Date</TableHead>
                <TableHead className="w-28">Time</TableHead>
                <TableHead className="min-w-40">Venue</TableHead>
                <TableHead className="w-24">Format</TableHead>
                <TableHead className="hidden w-28 md:table-cell">Voltage</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.map((match) => {
                const isCricket = match.sport === "cricket";
                return (
                  <TableRow key={match.id}>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium capitalize text-foreground">
                        {isCricket ? (
                          <CircleDot className="size-3.5 text-cricket" aria-hidden="true" />
                        ) : (
                          <Goal className="size-3.5 text-football" aria-hidden="true" />
                        )}
                        {match.sport}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block truncate font-medium text-foreground">
                        {match.homeTeam}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        vs {match.awayTeam}
                      </span>
                      {match.voltage && (
                        <span className="mt-1 block md:hidden">
                          <VoltageBadge voltage={match.voltage} />
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {match.tournament}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      <time dateTime={match.matchDate}>
                        {formatMatchDateRange(match.matchDate, match.endDate, {
                          includeYear: true,
                        })}
                      </time>
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                      <time dateTime={`${match.matchDate}T${match.matchTime}:00+06:00`}>
                        {formatTime12h(match.matchTime)}
                      </time>
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {match.venue}
                    </TableCell>
                    <TableCell>
                      {match.cricketFormat ? (
                        <Badge
                          variant="outline"
                          className="border-primary/40 text-[11px] font-semibold text-primary"
                        >
                          {match.cricketFormat}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground/60" aria-label="Not applicable">
                          —
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {match.voltage ? (
                        <VoltageBadge voltage={match.voltage} />
                      ) : (
                        <span
                          className="text-muted-foreground/60"
                          aria-label="No voltage"
                        >
                          —
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <AdminMatchActions
                        id={match.id}
                        homeTeam={match.homeTeam}
                        awayTeam={match.awayTeam}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <AdminPagination
        page={result.page}
        totalPages={result.totalPages}
        filters={filters}
      />
    </div>
  );
}

function AdminPagination({
  page,
  totalPages,
  filters,
}: {
  page: number;
  totalPages: number;
  filters: ReturnType<typeof parseAdminFilters>;
}) {
  if (totalPages <= 1) return null;

  const itemClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2.5 text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {totalPages}
      </p>
      <ul className="flex items-center gap-1">
        <li>
          {page > 1 ? (
            <Link
              href={buildAdminMatchesHref(filters, { page: page - 1 }, { resetPage: false })}
              rel="prev"
              aria-label="Previous page"
              className={cn(itemClass, "border-border text-muted-foreground hover:bg-accent hover:text-foreground")}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only sm:ms-1">Prev</span>
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className={cn(itemClass, "border-border/60 text-muted-foreground/40 pointer-events-none select-none")}
            >
              <ChevronLeft className="size-4" />
            </span>
          )}
        </li>
        <li>
          <span
            aria-current="page"
            className={cn(itemClass, "border-primary bg-primary text-primary-foreground")}
          >
            {page}
          </span>
        </li>
        <li>
          {page < totalPages ? (
            <Link
              href={buildAdminMatchesHref(filters, { page: page + 1 }, { resetPage: false })}
              rel="next"
              aria-label="Next page"
              className={cn(itemClass, "border-border text-muted-foreground hover:bg-accent hover:text-foreground")}
            >
              <span className="sr-only sm:not-sr-only sm:me-1">Next</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className={cn(itemClass, "border-border/60 text-muted-foreground/40 pointer-events-none select-none")}
            >
              <ChevronRight className="size-4" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
