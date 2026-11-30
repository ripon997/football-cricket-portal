import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Trophy } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-redirect";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "Sign in to manage the Matchday Dhaka match schedule.",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLoginPage({
  searchParams,
}: PageProps<"/admin/login">) {
  // Already signed in: no reason to show the form. getSession() swallows
  // expired/tampered tokens and returns null, so this also handles a stale
  // cookie without crashing.
  const session = await getSession();
  const raw = await searchParams;
  const nextParam = Array.isArray(raw.next) ? raw.next[0] : raw.next;
  const next = safeNextPath(nextParam);

  if (session) redirect(next);

  return (
    <main
      id="main"
      className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-12"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70 hero-glow"
      />

      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-sm">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to schedule
        </Link>

        <div className="rounded-2xl border border-border bg-card/80 p-6 shadow-xl backdrop-blur sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Trophy className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                Matchday Dhaka
              </p>
              <h1 className="text-lg font-bold tracking-tight text-foreground">
                Admin sign in
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            Use your administrator account to manage football and cricket
            fixtures.
          </p>

          <div className="mt-6">
            <LoginForm next={next} />
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Access is limited to administrators. Failed attempts are rate limited.
        </p>
      </div>
    </main>
  );
}
