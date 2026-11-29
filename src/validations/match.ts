import { z } from "zod";
import { isValidDateStr, isValidTimeStr } from "@/lib/date";

export const SportSchema = z.enum(["football", "cricket"]);
export const CricketFormatSchema = z.enum(["T20", "ODI", "Test"]);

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
  matchTime: timeField,
  venue: text(100, "venue"),
  cricketFormat: CricketFormatSchema.optional(),
  description: z
    .string()
    .trim()
    .max(1000, "description must be at most 1000 characters")
    .optional(),
});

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
  );

/**
 * Update accepts a partial body (PUT). Conditional rules only apply when the
 * relevant field is present, so e.g. editing a venue does not force the client
 * to resend cricketFormat.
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
  });

export type CreateMatchInput = z.infer<typeof createMatchSchema>;
export type UpdateMatchInput = z.infer<typeof updateMatchSchema>;
