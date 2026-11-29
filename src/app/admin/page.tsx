import { redirect } from "next/navigation";

/** /admin is just an entry point for the dashboard. */
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
