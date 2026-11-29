import { json, withRoute } from "@/lib/response";
import { destroySession, assertMutationSafe } from "@/lib/auth";

/** POST /api/auth/logout */
export const POST = withRoute(async (request: Request) => {
  assertMutationSafe(request);
  await destroySession();
  return json({ message: "Logged out" }, 200);
});
