import { cacheLife, cacheTag } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { Match, type MatchDocument, type Sport } from "@/models/Match";
import { serializeMatch, type MatchDTO } from "@/lib/serializers/match";
import { MATCHES_TAG } from "@/lib/cache-tags";
import { assertObjectId } from "@/lib/object-id";
import { AppError } from "@/lib/errors";
import {
  getTestEndDateIssue,
  type CreateMatchInput,
  type UpdateMatchInput,
} from "@/validations/match";
import type { PublicMatchesQuery } from "@/validations/query";

/** Fields every response may expose (password-like data does not exist here). */
const MATCH_FIELDS =
  "sport homeTeam awayTeam tournament matchDate endDate matchTime timezone venue cricketFormat voltage description createdAt updatedAt";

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

/**
 * Legacy documents (and every non-Test match) have no endDate stored, so they
 * must be treated as ending on their start date. `{ endDate: null }` matches
 * both a missing field and an explicit null in MongoDB; $exists: false is kept
 * for readability/index use.
 */
function endsOnOrAfter(date: string): Record<string, unknown> {
  return {
    $or: [
      { endDate: { $gte: date } },
      // Missing/null endDate means the match ends on its start date, so it
      // only covers `date` when that start date is on/after it.
      { endDate: { $exists: false }, matchDate: { $gte: date } },
      { endDate: null, matchDate: { $gte: date } },
    ],
  };
}

/** "A match covers this date" filter: matchDate <= D and (endDate ?? matchDate) >= D. */
export function buildCoveringDateFilter(date: string): Record<string, unknown> {
  return { $and: [{ matchDate: { $lte: date } }, endsOnOrAfter(date)] };
}

export function buildMatchFilter(filters: MatchFilters): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  const conditions: Record<string, unknown>[] = [];

  // Plain string comparisons on Dhaka "YYYY-MM-DD" values: no Date parsing.
  // A range takes precedence over a single `date` when both are supplied, which
  // matches the public UI rule "from/to overrides date".
  //
  // A date filter is an overlap query: a 5-day Test is included on each covered
  // day, and a range includes fixtures whose span intersects [from, to].
  if (filters.from || filters.to) {
    if (filters.to) conditions.push({ matchDate: { $lte: filters.to } });
    if (filters.from) conditions.push(endsOnOrAfter(filters.from));
  } else if (filters.date) {
    conditions.push({ matchDate: { $lte: filters.date } });
    conditions.push(endsOnOrAfter(filters.date));
  }

  if (filters.sport) filter.sport = filters.sport;
  if (filters.tournament) filter.tournament = filters.tournament;

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), "i");
    conditions.push({
      $or: [
        { homeTeam: regex },
        { awayTeam: regex },
        { tournament: regex },
        { venue: regex },
      ],
    });
  }

  if (conditions.length > 0) filter.$and = conditions;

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
  // `null` is the form/API "None" value, not a stored state: omit it so legacy
  // documents and new fixtures both simply have no voltage field.
  const { voltage, ...rest } = data;
  const payload = voltage ? { ...rest, voltage } : rest;

  const document = await Match.create(payload);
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
    .select("sport cricketFormat matchDate endDate")
    .lean<{
      sport: Sport;
      cricketFormat?: string;
      matchDate: string;
      endDate?: string;
    }>()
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

  // endDate must be present exactly when the match is (or becomes) a cricket
  // Test match. Converting Test -> T20/ODI or cricket -> football unsets it;
  // converting to Test requires a valid one, validated against the effective
  // start date (which may not be part of this partial update).
  const isTest = effectiveSport === "cricket" && effectiveFormat === "Test";
  const effectiveStart = data.matchDate ?? existing.matchDate;
  let effectiveEnd: string | undefined;

  if (isTest) {
    effectiveEnd = data.endDate ?? existing.endDate;
    const issue = getTestEndDateIssue({
      sport: effectiveSport,
      cricketFormat: effectiveFormat,
      matchDate: effectiveStart,
      endDate: effectiveEnd,
    });
    if (issue) throw new AppError(issue.message, 400);
  } else {
    if (data.endDate !== undefined) {
      throw new AppError(
        "End date is only allowed for cricket Test matches",
        400
      );
    }
  }

  const setFields: Record<string, unknown> = { ...data };
  delete setFields.endDate;
  delete setFields.voltage;
  if (isTest) setFields.endDate = effectiveEnd;
  if (data.voltage === "high" || data.voltage === "low") {
    setFields.voltage = data.voltage;
  }

  const unset: Record<string, 1> = {};
  if (!isTest) unset.endDate = 1;
  if (effectiveSport === "football") {
    delete setFields.cricketFormat;
    unset.cricketFormat = 1;
  }
  // `null` clears an existing label; an omitted voltage leaves it untouched.
  if (data.voltage === null) unset.voltage = 1;

  const update: Record<string, unknown> =
    Object.keys(unset).length > 0
      ? { $set: setFields, $unset: unset }
      : { $set: setFields };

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
  endDate?: string;
  matchTime: string;
  venue: string;
  cricketFormat?: string;
  voltage?: "high" | "low";
  description?: string;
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
    endDate: match.endDate,
    matchTime: match.matchTime,
    venue: match.venue,
    cricketFormat: match.cricketFormat,
    voltage: match.voltage,
    description: match.description,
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

/**
 * Per-sport totals for the current filters (ignoring any sport filter). The
 * homepage shows one count per column while keeping a single paginated result
 * set, so a page can contain fewer rows than the column header reports.
 */
export async function getPublicSportTotals(
  filters: MatchFilters
): Promise<{ cricket: number; football: number }> {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("minutes");

  await connectToDatabase();
  const base = buildMatchFilter({ ...filters, sport: undefined });
  const [cricket, football] = await Promise.all([
    Match.countDocuments({ ...base, sport: "cricket" }).exec(),
    Match.countDocuments({ ...base, sport: "football" }).exec(),
  ]);
  return { cricket, football };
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
