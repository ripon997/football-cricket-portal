import { json, withRoute } from "@/lib/response";
import { publicMatchesQuerySchema } from "@/validations/query";
import { listMatches, type MatchFilters } from "@/services/match.service";
import { serializeMatchForApi } from "@/lib/serializers/match";

/**
 * GET /api/matches
 * Public, read-only listing with filters and pagination.
 * Query: date | from/to, sport, tournament, search, page, limit (max 100).
 */
export const GET = withRoute(async (request: Request) => {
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
