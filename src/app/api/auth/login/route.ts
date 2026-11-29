import { json, withRoute, apiError } from "@/lib/response";
import { loginSchema } from "@/validations/login";
import { authenticateAdmin } from "@/services/admin.service";
import { createSession, assertMutationSafe } from "@/lib/auth";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** POST /api/auth/login */
export const POST = withRoute(async (request: Request) => {
  assertMutationSafe(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", 400);
  }

  const { email, password } = loginSchema.parse(body);
  const result = await authenticateAdmin(email, password, getClientIp(request));

  if (!result.admin) {
    return apiError(result.error ?? "Invalid credentials", result.status);
  }

  await createSession(result.admin.id, result.admin.email);
  return json({ admin: result.admin }, 200);
});
