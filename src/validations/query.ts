import { z } from "zod";
import { isValidDateStr } from "@/lib/date";

export const dateQuerySchema = z
  .string()
  .trim()
  .refine((value) => isValidDateStr(value), {
    message: "date must be a valid YYYY-MM-DD calendar date",
  });

export const sportQuerySchema = z.enum(["football", "cricket"]);

export const tournamentQuerySchema = z.string().trim().min(1).max(100);

export const searchQuerySchema = z.string().trim().min(1).max(200);

export const pageQuerySchema = z
  .string()
  .regex(/^\d+$/, "must be a positive integer")
  .transform((value) => Number.parseInt(value, 10))
  .pipe(z.number().int().min(1).max(1_000_000));

export const limitQuerySchema = z
  .string()
  .regex(/^\d+$/, "must be a positive integer")
  .transform((value) => Number.parseInt(value, 10))
  .pipe(z.number().int().min(1).max(100));

export const MAX_PAGE_LIMIT = 100;

export const publicMatchesQuerySchema = z
  .object({
    date: dateQuerySchema.optional(),
    from: dateQuerySchema.optional(),
    to: dateQuerySchema.optional(),
    sport: sportQuerySchema.optional(),
    tournament: tournamentQuerySchema.optional(),
    search: searchQuerySchema.optional(),
    page: pageQuerySchema.optional().transform((value) => value ?? 1),
    limit: limitQuerySchema.optional().transform((value) => value ?? 10),
  })
  .refine((data) => !data.from || !data.to || data.from <= data.to, {
    message: "from must be less than or equal to to",
    path: ["to"],
  });

export type PublicMatchesQuery = z.infer<typeof publicMatchesQuerySchema>;
