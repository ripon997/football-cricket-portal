import { cacheLife, cacheTag } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { Match, type MatchDocument, type Sport } from "@/models/Match";
import { serializeMatch, type MatchDTO } from "@/lib/serializers/match";
import { MATCHES_TAG } from "@/lib/cache-tags";
import { assertObjectId } from "@/lib/object-id";
import { AppError } from "@/lib/errors";
import type { CreateMatchInput, UpdateMatchInput } from "@/validations/match";
import type { PublicMatchesQuery } from "@/validations/query";

/** Fields every response may expose (password-like data does not exist here). */
const MATCH_FIELDS =
  "sport homeTeam awayTeam tournament matchDate matchTime timezone venue cricketFormat description createdAt updatedAt";

export interface MatchListResult {
  data: MatchDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type MatchFilters = Pick<
  PublicMatchesQuery,
  "date" | "from" | "to" | "sport" | "tournament" | "search"
>;

/** Escape a user term so it can only ever match literally inside a regex. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildMatchFilter(filters: MatchFilters): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  // Plain string comparisons on the Dhaka "YYYY-MM-DD" field: no Date parsing.
  // A range takes precedence over a single `date` when both are supplied, which
  // matches the public UI rule "from/to overrides date".
  if (filters.from || filters.to) {
    const range: Record<string, string> = {};
    if (filters.from) range.$gte = filters.from;
    if (filters.to) range.$lte = filters.to;
    filter.matchDate = range;
  } else if (filters.date) {
    filter.matchDate = filters.date;
  }

  if (filters.sport) filter.sport = filters.sport;
  if (filters.tournament) filter.tournament = filters.tournament;

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), "i");
    filter.$or = [
      { homeTeam: regex },
      { awayTeam: regex },
      { tournament: regex },
      { venue: regex },
    ];
  }

  return filter;
}

export async function listMatches(
  filters: MatchFilters,
  page: number,
  limit: number
): Promise<MatchListResult> {
  await connectToDatabase();

  const filter = buildMatchFilter(filters);
  const skip = (page - 1) * limit;

  // Count and page query run in parallel to keep latency down.
  const [documents, total] = await Promise.all([
    Match.find(filter)
      .select(MATCH_FIELDS)
      .sort({ matchDate: 1, matchTime: 1 })
      .skip(skip)
      .limit(limit)
      .lean<MatchDocument[]>()
      .exec(),
    Match.countDocuments(filter).exec(),
  ]);

  return {
    data: documents.map(serializeMatch),
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export async function getMatchById(id: string): Promise<MatchDTO | null> {
  assertObjectId(id);
  await connectToDatabase();
  const document = await Match.findById(id)
    .select(MATCH_FIELDS)
    .lean<MatchDocument>()
    .exec();
  return document ? serializeMatch(document) : null;
}

export async function createMatch(data: CreateMatchInput): Promise<MatchDTO> {
  await connectToDatabase();
  const document = await Match.create(data);
  return serializeMatch(document.toObject() as MatchDocument);
}

/**
 * Partial update.
 *
 * Cricket-only cleanup: switching a match to football must also remove
 * `cricketFormat`, which `findByIdAndUpdate` will not do on its own (document
 * pre-save hooks do not run for update queries).
 */
export async function updateMatch(
  id: string,
  data: UpdateMatchInput
): Promise<MatchDTO | null> {
  assertObjectId(id);
  await connectToDatabase();

  // The stored sport decides the cricketFormat rule when the body does not
  // change sport, so load it first (also distinguishes 404 from a bad payload).
  const existing = await Match.findById(id)
    .select("sport cricketFormat")
    .lean<{ sport: Sport; cricketFormat?: string }>()
    .exec();
  if (!existing) return null;

  const effectiveSport = data.sport ?? existing.sport;
  const effectiveFormat = data.cricketFormat ?? existing.cricketFormat;

  if (effectiveSport === "football" && data.cricketFormat !== undefined) {
    throw new AppError("cricketFormat must not be set for football", 400);
  }
  if (effectiveSport === "cricket" && !effectiveFormat) {
    throw new AppError("cricketFormat is required for cricket", 400);
  }

  const setFields: Record<string, unknown> = { ...data };
  let update: Record<string, unknown> = setFields;

  if (effectiveSport === "football") {
    delete setFields.cricketFormat;
    update = { $set: setFields, $unset: { cricketFormat: 1 } };
  }

  const document = await Match.findByIdAndUpdate(id, update, {
    returnDocument: "after",
    runValidators: true,
  })
    .select(MATCH_FIELDS)
    .lean<MatchDocument>()
    .exec();
  return document ? serializeMatch(document) : null;
}

export async function deleteMatch(id: string): Promise<MatchDTO | null> {
  assertObjectId(id);
  await connectToDatabase();
  const document = await Match.findByIdAndDelete(id)
    .select(MATCH_FIELDS)
    .lean<MatchDocument>()
    .exec();
  return document ? serializeMatch(document) : null;
}

/* ------------------------------------------------------------------------- *
 * Public (cached) queries for the schedule page.
 *
 * Results are mapped to plain serializable objects and tagged with
 * MATCHES_TAG, so admin create/update/delete (which calls revalidateMatchData)
 * refreshes the public page on demand.
 * ------------------------------------------------------------------------- */

export interface PublicMatch {
  id: string;
  sport: Sport;
  homeTeam: string;
  awayTeam: string;
  tournament: string;
  matchDate: string;
  matchTime: string;
  venue: string;
  cricketFormat?: string;
}

export interface PublicMatchList {
  data: PublicMatch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function toPublicMatch(match: MatchDTO): PublicMatch {
  return {
    id: match.id,
    sport: match.sport,
    homeTeam: match.homeTeam,
    awayTeam: match.awayTeam,
    tournament: match.tournament,
    matchDate: match.matchDate,
    matchTime: match.matchTime,
    venue: match.venue,
    cricketFormat: match.cricketFormat,
  };
}

export async function getPublicMatches(
  filters: MatchFilters,
  page: number,
  limit: number
): Promise<PublicMatchList> {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("minutes");

  const result = await listMatches(filters, page, limit);
  return { ...result, data: result.data.map(toPublicMatch) };
}

/** Distinct tournament names for the filter select, alphabetically sorted. */
export async function getTournamentOptions(): Promise<string[]> {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("hours");

  await connectToDatabase();
  const values = (await Match.distinct("tournament").exec()) as unknown[];

  return values
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .sort((a, b) => a.localeCompare(b));
}
