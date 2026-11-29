import mongoose, { Schema, type Model, type Types } from "mongoose";
import { isValidDateStr, isValidTimeStr } from "@/lib/date";

export type Sport = "football" | "cricket";
export type CricketFormat = "T20" | "ODI" | "Test";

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
  matchDate: string; // "YYYY-MM-DD"
  matchTime: string; // "HH:mm"
  timezone: string; // default "Asia/Dhaka"
  venue: string;
  cricketFormat?: CricketFormat; // required for cricket, absent for football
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
  },
  { timestamps: true }
);

// Defence in depth: drop cricketFormat for football on every save.
MatchSchema.pre("save", function () {
  if (this.sport === "football") {
    this.cricketFormat = undefined;
  }
});

MatchSchema.index({ matchDate: 1, matchTime: 1 });
MatchSchema.index({ sport: 1, matchDate: 1 });
MatchSchema.index({ tournament: 1 });
MatchSchema.index({ homeTeam: 1 });
MatchSchema.index({ awayTeam: 1 });

// Guard against model re-compilation during Next.js dev hot-reloading.
export const Match: Model<MatchAttrs> =
  (mongoose.models.Match as Model<MatchAttrs> | undefined) ??
  mongoose.model<MatchAttrs>("Match", MatchSchema);
