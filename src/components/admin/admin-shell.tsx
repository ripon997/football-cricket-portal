"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  ListChecks,
  Menu,
  PlusCircle,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LogoutButton } from "@/components/admin/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

interface AdminShellProps {
  admin: { name: string; email: string };
  children: ReactNode;
}

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/matches", label: "Manage Matches", icon: ListChecks },
  { href: "/admin/matches/new", label: "Add Match", icon: PlusCircle },
] as const;

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/admin/matches/new") return pathname === href;
  if (href === "/admin/matches") {
    return (
      pathname === "/admin/matches" ||
      /^\/admin\/matches\/[^/]+\/edit$/.test(pathname)
    );
  }
  return pathname === href;
}

function Brand() {
  return (
    <Link
      href="/admin/dashboard"
      className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Trophy className="size-5" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight text-foreground">
          Matchday Dhaka
        </span>
        <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          <ShieldCheck className="size-3" aria-hidden="true" />
          Admin
        </span>
      </span>
    </Link>
  );
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-1">
      {NAV.map((item) => {
        const active = isActivePath(pathname, item.href);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function AccountBlock({ admin }: { admin: AdminShellProps["admin"] }) {
  return (
    <div className="rounded-xl border border-border bg-secondary/40 p-3">
      <p className="truncate text-sm font-semibold text-foreground" title={admin.name}>
        {admin.name}
      </p>
      <p className="truncate text-xs text-muted-foreground" title={admin.email}>
        {admin.email}
      </p>
      <LogoutButton className="mt-2 h-8 w-full justify-start px-2 text-muted-foreground hover:text-foreground" />
    </div>
  );
}

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card/60 p-4 lg:flex">
        <div className="flex items-center justify-between gap-2 px-1 py-2">
          <Brand />
          <ThemeToggle />
        </div>
        <nav aria-label="Admin" className="mt-6 flex-1">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Manage
          </p>
          <NavLinks pathname={pathname} />
          <Link
            href="/"
            className="mt-6 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            View public site
          </Link>
        </nav>
        <AccountBlock admin={admin} />
      </aside>

      <div className="lg:pl-64">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
          <Brand />
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Open admin menu"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
            <SheetContent side="left" className="flex w-72 flex-col p-4">
              <SheetHeader className="p-1 text-left">
                <SheetTitle className="sr-only">Admin navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  Dashboard, matches and account actions.
                </SheetDescription>
                <div className="flex items-center justify-between gap-2">
                  <Brand />
                  <ThemeToggle />
                </div>
              </SheetHeader>
              <nav aria-label="Admin" className="mt-6 flex-1">
                <NavLinks
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
                <Link
                  href="/"
                  className="mt-6 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  View public site
                </Link>
              </nav>
              <AccountBlock admin={admin} />
            </SheetContent>
            </Sheet>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
