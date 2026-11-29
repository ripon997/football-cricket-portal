import { json, withRoute, apiError } from "@/lib/response";
import { updateMatchSchema } from "@/validations/match";
import { requireAdmin, assertMutationSafe } from "@/lib/auth";
import { getMatchById, updateMatch, deleteMatch } from "@/services/match.service";
import { serializeMatchForApi } from "@/lib/serializers/match";
import { revalidateMatchData } from "@/lib/revalidate";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/admin/matches/[id] */
export const GET = withRoute<RouteContext>(async (_request, { params }) => {
  await requireAdmin();

  const { id } = await params;
  const match = await getMatchById(id);
  if (!match) return apiError("Match not found", 404);
  return json(serializeMatchForApi(match), 200);
});

/** PUT /api/admin/matches/[id] - partial update. */
export const PUT = withRoute<RouteContext>(async (request, { params }) => {
  await requireAdmin();
  assertMutationSafe(request);

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", 400);
  }

  const data = updateMatchSchema.parse(body);
  const match = await updateMatch(id, data);
  if (!match) return apiError("Match not found", 404);

  revalidateMatchData();
  return json(serializeMatchForApi(match), 200);
});

/** DELETE /api/admin/matches/[id] */
export const DELETE = withRoute<RouteContext>(async (request, { params }) => {
  await requireAdmin();
  assertMutationSafe(request);

  const { id } = await params;
  const deleted = await deleteMatch(id);
  if (!deleted) return apiError("Match not found", 404);

  revalidateMatchData();
  return json({ message: "Match deleted" }, 200);
});
