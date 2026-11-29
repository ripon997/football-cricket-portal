import { Types } from "mongoose";
import { AppError } from "@/lib/errors";

/**
 * Validate a route parameter as a 24-character hex ObjectId.
 * `Types.ObjectId.isValid` alone also accepts any 12-byte string, which would
 * silently produce an empty query result instead of a clear 400.
 */
export function assertObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id) || !/^[a-f\d]{24}$/i.test(id)) {
    throw new AppError("Invalid match id", 400);
  }
}
