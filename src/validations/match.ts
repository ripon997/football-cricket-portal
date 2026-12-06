import { z } from "zod";
import { daysBetween, isValidDateStr, isValidTimeStr } from "@/lib/date";

export const SportSchema = z.enum(["football", "cricket"]);
export const CricketFormatSchema = z.enum(["T20", "ODI", "Test"]);
export const VoltageSchema = z.enum(["high", "low"]);

/** A Test match may span at most 5 days, i.e. endDate - matchDate <= 4. */
export const MAX_TEST_SPAN_DAYS = 4;

const dateField = z
  .string()
  .trim()
  .refine((value) => isValidDateStr(value), {
    message: "date must be a valid YYYY-MM-DD calendar date",
  });

const timeField = z
  .string()
  .trim()
  .refine((value) => isValidTimeStr(value), {
    message: "time must be a valid HH:mm time (24-hour)",
  });

const text = (max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const matchFields = z.object({
  sport: SportSchema,
  homeTeam: text(100, "homeTeam"),
  awayTeam: text(100, "awayTeam"),
  tournament: text(100, "tournament"),
  matchDate: dateField,
  /** Optional "YYYY-MM-DD"; only allowed for cricket Test matches. */
  endDate: dateField.optional(),
  matchTime: timeField,
  venue: text(100, "venue"),
  cricketFormat: CricketFormatSchema.optional(),
  /**
   * Optional admin highlight. `null` is an explicit "clear" for updates; an
   * omitted value leaves the stored label untouched.
   */
  voltage: VoltageSchema.nullish(),
  description: z
    .string()
    .trim()
    .max(1000, "description must be at most 1000 characters")
    .optional(),
});

/**
 * Cross-field end-date rule shared by the form, Server Actions, API routes and
 * the service layer. Returns the first issue, or null when the combination is
 * valid.
 */
export function getTestEndDateIssue(input: {
  sport: string;
  cricketFormat?: string;
  matchDate?: string;
  endDate?: string | null;
}): { message: string; field: "endDate" } | null {
  const { sport, cricketFormat, matchDate, endDate } = input;
  const isTest = sport === "cricket" && cricketFormat === "Test";
  const hasEndDate = typeof endDate === "string" && endDate.trim().length > 0;

  if (!isTest) {
    return hasEndDate
      ? {
          message: "End date is only allowed for cricket Test matches",
          field: "endDate",
        }
      : null;
  }

  if (!hasEndDate) {
    return { message: "End date is required for Test matches", field: "endDate" };
  }

  const trimmedEnd = (endDate as string).trim();
  if (!isValidDateStr(trimmedEnd)) {
    return {
      message: "date must be a valid YYYY-MM-DD calendar date",
      field: "endDate",
    };
  }

  // Without a start date we cannot check order/span; the start date field has
  // its own validation.
  if (!matchDate || !isValidDateStr(matchDate)) return null;

  const span = daysBetween(matchDate, trimmedEnd);
  if (span < 0) {
    return {
      message: "End date cannot be earlier than the start date",
      field: "endDate",
    };
  }
  if (span > MAX_TEST_SPAN_DAYS) {
    return {
      message: "A Test match can span at most 5 days",
      field: "endDate",
    };
  }

  return null;
}

function withEndDateIssue(
  data: {
    sport: string;
    cricketFormat?: string;
    matchDate?: string;
    endDate?: string | null;
  },
  ctx: z.RefinementCtx
) {
  const issue = getTestEndDateIssue(data);
  if (issue) {
    ctx.addIssue({
      code: "custom",
      message: issue.message,
      path: [issue.field],
    });
  }
}

export const createMatchSchema = matchFields
  .refine(
    (data) =>
      data.sport === "cricket"
        ? data.cricketFormat !== undefined
        : data.cricketFormat === undefined,
    {
      message:
        "cricketFormat is required for cricket and must not be set for football",
      path: ["cricketFormat"],
    }
  )
  .superRefine((data, ctx) => withEndDateIssue(data, ctx));

/**
 * Update accepts a partial body (PUT). Conditional rules only apply when the
 * relevant field is present, so e.g. editing a venue does not force the client
 * to resend cricketFormat or endDate. The service additionally validates the
 * effective combination against the stored document.
 */
export const updateMatchSchema = matchFields
  .partial()
  .refine(
    (data) =>
      data.sport === "football" ? data.cricketFormat === undefined : true,
    {
      message: "cricketFormat must not be set for football",
      path: ["cricketFormat"],
    }
  )
  .refine(
    (data) =>
      data.sport === "cricket" ? data.cricketFormat !== undefined : true,
    {
      message: "cricketFormat is required for cricket",
      path: ["cricketFormat"],
    }
  )
  .refine((data) => Object.keys(data).length > 0, {
    message: "at least one field is required",
    path: [],
  })
  .superRefine((data, ctx) => {
    // Only enforce when the payload itself determines the format, otherwise
    // the service checks the combination against the stored match.
    if (data.sport === "football") {
      if (data.endDate !== undefined) {
        ctx.addIssue({
          code: "custom",
          message: "End date is only allowed for cricket Test matches",
          path: ["endDate"],
        });
      }
      return;
    }

    if (data.cricketFormat === undefined) return;
    withEndDateIssue(
      {
        sport: "cricket",
        cricketFormat: data.cricketFormat,
        matchDate: data.matchDate,
        endDate: data.endDate,
      },
      ctx
    );
  });

export type CreateMatchInput = z.infer<typeof createMatchSchema>;
export type UpdateMatchInput = z.infer<typeof updateMatchSchema>;
