import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getSession } from "@/lib/auth";
import { getAdminById } from "@/services/admin.service";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin · Matchday Dhaka" },
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Server-side gate for every admin page.
 *
 * `getSession()` returns null for a missing, expired, or tampered token, so a
 * stale cookie is redirected gracefully instead of crashing. Individual pages,
 * actions and route handlers still call `requireAdmin()` themselves — this
 * layout is defence in depth, not the only check.
 */
export default async function ProtectedAdminLayout({
  children,
}: LayoutProps<"/admin">) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  // The session JWT can outlive the account (e.g. admin deleted in Mongo).
  const admin = await getAdminById(session.adminId);
  if (!admin) redirect("/admin/login");

  return (
    <AdminShell admin={{ name: admin.name, email: admin.email }}>
      {children}
    </AdminShell>
  );
}
