import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getTodayDhaka } from "@/lib/date";
import { MatchForm } from "@/components/admin/match-form";

export const metadata: Metadata = { title: "Add Match" };

export const instant = false;

export default async function AdminNewMatchPage() {
  await connection();
  await requireAdmin();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Add Match
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a football or cricket fixture. It appears on the public
          schedule immediately.
        </p>
      </header>

      <MatchForm
        mode="create"
        defaultValues={{
          sport: "football",
          homeTeam: "",
          awayTeam: "",
          tournament: "",
          matchDate: getTodayDhaka(),
          matchTime: "18:00",
          venue: "",
          voltage: null,
          description: "",
        }}
      />
    </div>
  );
}
