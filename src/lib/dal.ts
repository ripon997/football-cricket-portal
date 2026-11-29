import { connectToDatabase } from "@/lib/mongodb";
import { Admin } from "@/models/Admin";
import { LoginAttempt } from "@/models/LoginAttempt";

/** Admin by email, including the (normally hidden) password hash for login. */
export async function getAdminForLogin(email: string) {
  await connectToDatabase();
  return Admin.findOne({ email }).select("+passwordHash").lean().exec();
}

export async function getLoginAttempt(email: string, ip: string) {
  await connectToDatabase();
  return LoginAttempt.findOne({ email, ip }).lean().exec();
}

export interface FailedAttemptResult {
  count: number;
  locked: boolean;
  remainingLockMs: number;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;

/**
 * Record one failed login and apply a 5-attempts-per-15-minutes lockout.
 *
 * Storage is MongoDB (not memory), so it behaves correctly on serverless where
 * any instance may serve the next request. The unique (email, ip) index makes
 * concurrent first failures collide; on that race we fall back to an update so
 * the counter is still accurate.
 */
export async function recordFailedAttempt({
  email,
  ip,
}: {
  email: string;
  ip: string;
}): Promise<FailedAttemptResult> {
  await connectToDatabase();
  const now = Date.now();

  const existing = await LoginAttempt.findOne({ email, ip }).lean().exec();

  // Still locked: report remaining time without extending it.
  if (existing?.lockUntil && existing.lockUntil.getTime() > now) {
    return {
      count: existing.count,
      locked: true,
      remainingLockMs: existing.lockUntil.getTime() - now,
    };
  }

  // Existing window is stale -> start over at 1.
  const windowExpired = existing
    ? now - existing.firstAttemptAt.getTime() > WINDOW_MS
    : false;

  let count: number;

  if (!existing) {
    try {
      await LoginAttempt.create({ email, ip, count: 1, firstAttemptAt: new Date(now) });
      return { count: 1, locked: false, remainingLockMs: 0 };
    } catch (error) {
      if (
        !(typeof error === "object" && error !== null && "code" in error &&
          (error as { code?: unknown }).code === 11000)
      ) {
        throw error;
      }
      // Another request created the record first: increment it below.
      count = 1;
    }
  } else {
    count = windowExpired ? 0 : existing.count;
  }

  count += 1;
  const locked = count >= MAX_ATTEMPTS;
  const lockUntil = locked ? new Date(now + LOCKOUT_MS) : undefined;

  const updated = await LoginAttempt.findOneAndUpdate(
    { email, ip },
    {
      $set: {
        count,
        ...(windowExpired ? { firstAttemptAt: new Date(now) } : {}),
        ...(lockUntil ? { lockUntil } : {}),
      },
      ...(lockUntil ? {} : { $unset: { lockUntil: 1 } }),
    },
    { returnDocument: "after" }
  )
    .lean()
    .exec();

  return {
    count: updated?.count ?? count,
    locked: Boolean(updated?.lockUntil && updated.lockUntil.getTime() > now),
    remainingLockMs: updated?.lockUntil
      ? Math.max(updated.lockUntil.getTime() - now, 0)
      : 0,
  };
}

/** Clear the failure counter after a successful login. */
export async function resetAttempts(email: string, ip: string): Promise<void> {
  await connectToDatabase();
  await LoginAttempt.deleteOne({ email, ip }).exec();
}
