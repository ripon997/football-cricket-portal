import { json, withRoute, apiError } from "@/lib/response";
import { getSession } from "@/lib/auth";
import { getAdminById } from "@/services/admin.service";

/** GET /api/auth/me - the current admin, or 401. */
export const GET = withRoute(async () => {
  const session = await getSession();
  if (!session) return apiError("Unauthorized", 401);

  const admin = await getAdminById(session.adminId);
  // Session is valid but the account is gone (e.g. deleted).
  if (!admin) return apiError("Unauthorized", 401);

  return json(
    {
      authenticated: true,
      admin: { id: session.adminId, email: admin.email, name: admin.name },
    },
    200
  );
});
