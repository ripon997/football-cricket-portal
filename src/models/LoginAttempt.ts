import mongoose, { Schema, type Model } from "mongoose";

/**
 * Brute-force counter. One record per email + IP, so it works on serverless
 * (no in-memory state). Lockouts are timed in the database and records are
 * removed automatically a day after their last update.
 */
export interface LoginAttemptAttrs {
  email: string; // lowercase, trimmed
  ip: string;
  count: number; // failed attempts in the current window
  firstAttemptAt: Date; // start of the current failure window
  lockUntil?: Date; // while in the future, logins are rejected
  createdAt: Date;
  updatedAt: Date;
}

const LoginAttemptSchema = new Schema<LoginAttemptAttrs>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    ip: { type: String, required: true, trim: true, maxlength: 100 },
    count: { type: Number, required: true, default: 0, min: 0 },
    firstAttemptAt: { type: Date, required: true },
    lockUntil: { type: Date },
  },
  { timestamps: true }
);

LoginAttemptSchema.index({ email: 1, ip: 1 }, { unique: true });
// Housekeeping: drop stale counters a day after the last activity. This is far
// beyond the 15-minute lockout, so it can never shorten an active lockout.
LoginAttemptSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

// Guard against model re-compilation during Next.js dev hot-reloading.
export const LoginAttempt: Model<LoginAttemptAttrs> =
  (mongoose.models.LoginAttempt as Model<LoginAttemptAttrs> | undefined) ??
  mongoose.model<LoginAttemptAttrs>("LoginAttempt", LoginAttemptSchema);
