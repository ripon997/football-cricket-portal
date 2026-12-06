import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getMatchById } from "@/services/match.service";
import { MatchForm } from "@/components/admin/match-form";

export const metadata: Metadata = { title: "Edit Match" };

export const instant = false;

export default async function AdminEditMatchPage({
  params,
}: PageProps<"/admin/matches/[id]/edit">) {
  await connection();
  await requireAdmin();

  const { id } = await params;

  // An invalid ObjectId is a malformed URL, not a server error: show the 404
  // page. Re-throw anything that is not the id guard.
  let match = null;
  try {
    match = await getMatchById(id);
  } catch (error) {
    if (error instanceof AppError && error.status === 400) notFound();
    throw error;
  }

  if (!match) notFound();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Edit Match
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {match.homeTeam} vs {match.awayTeam} · {match.tournament}
        </p>
      </header>

      <MatchForm
        mode="edit"
        matchId={id}
        defaultValues={{
          sport: match.sport,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          tournament: match.tournament,
          matchDate: match.matchDate,
          endDate: match.endDate,
          matchTime: match.matchTime,
          venue: match.venue,
          cricketFormat: match.cricketFormat,
          voltage: match.voltage ?? null,
          description: match.description ?? "",
        }}
      />
    </div>
  );
}
