import type {
  CricketFormat,
  MatchAttrs,
  MatchDocument,
  Sport,
} from "@/models/Match";

/**
 * Plain, JSON-safe shape of a match.
 *
 * This is the only shape that may cross a Server -> Client boundary (page props
 * and Server Action results). It deliberately contains no Mongoose document,
 * ObjectId, Date or `__v`: React can only serialize plain objects, and an
 * ObjectId's `toJSON` triggers the "Only plain objects can be passed to Client
 * Components" error.
 */
export interface MatchDTO extends MatchAttrs {
  id: string;
  sport: Sport;
  cricketFormat?: CricketFormat;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/**
 * HTTP/JSON representation used by the existing API routes.
 *
 * It keeps the historical `_id` key (rather than `id`) so API clients see the
 * same JSON shape they always have; everything else is the same plain DTO.
 */
export function serializeMatchForApi(match: MatchDTO): Omit<MatchDTO, "id"> & {
  _id: string;
} {
  const { id, ...rest } = match;
  return { _id: id, ...rest };
}

/** Convert a lean/hydrated Mongoose match into the plain serialized DTO. */
export function serializeMatch(document: MatchDocument): MatchDTO {
  return {
    id: document._id.toString(),
    sport: document.sport,
    homeTeam: document.homeTeam,
    awayTeam: document.awayTeam,
    tournament: document.tournament,
    matchDate: document.matchDate,
    endDate: document.endDate,
    matchTime: document.matchTime,
    timezone: document.timezone,
    venue: document.venue,
    cricketFormat: document.cricketFormat,
    voltage: document.voltage,
    description: document.description,
    createdAt: new Date(document.createdAt).toISOString(),
    updatedAt: new Date(document.updatedAt).toISOString(),
  };
}
