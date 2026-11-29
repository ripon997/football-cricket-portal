import { json, withRoute, apiError } from "@/lib/response";
import { publicMatchesQuerySchema } from "@/validations/query";
import { createMatchSchema } from "@/validations/match";
import { requireAdmin, assertMutationSafe } from "@/lib/auth";
import { listMatches, createMatch, type MatchFilters } from "@/services/match.service";
import { serializeMatchForApi } from "@/lib/serializers/match";
import { revalidateMatchData } from "@/lib/revalidate";

/** GET /api/admin/matches - same filters as the public endpoint, admin-only. */
export const GET = withRoute(async (request: Request) => {
  await requireAdmin();

  const { searchParams } = new URL(request.url);
  const query = publicMatchesQuerySchema.parse(Object.fromEntries(searchParams));

  const filters: MatchFilters = {
    date: query.date,
    from: query.from,
    to: query.to,
    sport: query.sport,
    tournament: query.tournament,
    search: query.search,
  };

  const result = await listMatches(filters, query.page, query.limit);
  return json(
    { ...result, data: result.data.map(serializeMatchForApi) },
    200
  );
});

/** POST /api/admin/matches - create a match. */
export const POST = withRoute(async (request: Request) => {
  await requireAdmin();
  assertMutationSafe(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", 400);
  }

  const data = createMatchSchema.parse(body);
  const match = await createMatch(data);
  revalidateMatchData();
  return json(serializeMatchForApi(match), 201);
});
