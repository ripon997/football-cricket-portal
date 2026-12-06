import mongoose, { Schema, type Model, type Types } from "mongoose";
import { daysBetween, isValidDateStr, isValidTimeStr } from "@/lib/date";

export type Sport = "football" | "cricket";
export type CricketFormat = "T20" | "ODI" | "Test";
/** Admin-chosen highlight label. Absent means no label. */
export type Voltage = "high" | "low";

/**
 * Plain document shape (no `Document` inheritance) so `.lean()` results can be
 * typed precisely across the app.
 *
 * `matchDate` / `matchTime` are Dhaka wall-clock strings on purpose: they are
 * stored and compared as text and never converted through `new Date()`.
 */
export interface MatchAttrs {
  sport: Sport;
  homeTeam: string;
  awayTeam: string;
  tournament: string;
  matchDate: string; // "YYYY-MM-DD" -- start date
  /**
   * "YYYY-MM-DD" end date, only for cricket Test matches. Absent everywhere
   * else; legacy documents have no endDate and are treated as single-day.
   */
  endDate?: string;
  matchTime: string; // "HH:mm"
  timezone: string; // default "Asia/Dhaka"
  venue: string;
  cricketFormat?: CricketFormat; // required for cricket, absent for football
  /** Optional admin highlight; legacy documents simply have no value. */
  voltage?: Voltage;
  description?: string;
}

/**
 * Shape of a stored match (lean or hydrated), i.e. before serialization.
 * Never pass this to a Client Component: use `serializeMatch` instead.
 */
export interface MatchDocument extends MatchAttrs {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  __v?: number;
}

const MatchSchema = new Schema<MatchAttrs>(
  {
    sport: {
      type: String,
      enum: ["football", "cricket"],
      required: true,
    },
    homeTeam: { type: String, required: true, trim: true, maxlength: 100 },
    awayTeam: { type: String, required: true, trim: true, maxlength: 100 },
    tournament: { type: String, required: true, trim: true, maxlength: 100 },
    matchDate: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value: string) => isValidDateStr(value),
        message: "matchDate must be a valid YYYY-MM-DD date",
      },
    },
    endDate: {
      type: String,
      trim: true,
      validate: {
        validator: (value: string | undefined) =>
          value === undefined || value === null || isValidDateStr(value),
        message: "endDate must be a valid YYYY-MM-DD date",
      },
    },
    matchTime: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value: string) => isValidTimeStr(value),
        message: "matchTime must be a valid HH:mm time",
      },
    },
    timezone: {
      type: String,
      required: true,
      default: "Asia/Dhaka",
      enum: ["Asia/Dhaka"],
    },
    venue: { type: String, required: true, trim: true, maxlength: 100 },
    cricketFormat: {
      type: String,
      enum: ["T20", "ODI", "Test"],
      // Cricket fixtures must declare a format; football fixtures must not.
      required: function (this: MatchAttrs) {
        return this.sport === "cricket";
      },
    },
    description: { type: String, trim: true, maxlength: 1000 },
    voltage: {
      type: String,
      enum: ["high", "low"],
    },
  },
  { timestamps: true }
);

// Defence in depth, mirroring the Zod rules for writes that bypass the form
// (scripts, direct model use): drop cricket-only fields where they do not
// belong, and normalise a Test match's end date.
MatchSchema.pre("validate", function () {
  if (this.sport === "football") {
    this.cricketFormat = undefined;
    this.endDate = undefined;
    return;
  }

  if (this.cricketFormat !== "Test") {
    this.endDate = undefined;
    return;
  }

  // A Test match is multi-day. Legacy/missing values default to a one-day
  // span so an older document can still be saved without a migration.
  if (!this.endDate) {
    this.endDate = this.matchDate;
  }
});

MatchSchema.pre("validate", function () {
  if (this.sport !== "cricket" || this.cricketFormat !== "Test") return;
  if (!this.endDate || !this.matchDate) return;
  if (!isValidDateStr(this.endDate) || !isValidDateStr(this.matchDate)) return;

  const span = daysBetween(this.matchDate, this.endDate);
  if (span < 0) {
    this.invalidate("endDate", "endDate cannot be earlier than matchDate");
  } else if (span > 4) {
    this.invalidate("endDate", "A Test match can span at most 5 days");
  }
});

MatchSchema.index({ matchDate: 1, matchTime: 1 });
// Supports the "match covers this date" overlap queries (start <= D <= end).
MatchSchema.index({ matchDate: 1, endDate: 1 });
MatchSchema.index({ sport: 1, matchDate: 1 });
MatchSchema.index({ tournament: 1 });
MatchSchema.index({ homeTeam: 1 });
MatchSchema.index({ awayTeam: 1 });

// Guard against model re-compilation during Next.js dev hot-reloading.
export const Match: Model<MatchAttrs> =
  (mongoose.models.Match as Model<MatchAttrs> | undefined) ??
  mongoose.model<MatchAttrs>("Match", MatchSchema);
