import mongoose, { Schema, type Model } from "mongoose";

/**
 * Admin account. `passwordHash` is `select: false`, so it is excluded from every
 * query unless a caller explicitly asks for it with `.select("+passwordHash")`.
 */
export interface AdminAttrs {
  email: string; // unique, lowercase, trimmed
  passwordHash: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSchema = new Schema<AdminAttrs>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: true }
);

// Guard against model re-compilation during Next.js dev hot-reloading.
export const Admin: Model<AdminAttrs> =
  (mongoose.models.Admin as Model<AdminAttrs> | undefined) ??
  mongoose.model<AdminAttrs>("Admin", AdminSchema);
