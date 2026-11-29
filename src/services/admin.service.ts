import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { Admin } from "@/models/Admin";
import {
  getAdminForLogin,
  getLoginAttempt,
  recordFailedAttempt,
  resetAttempts,
} from "@/lib/dal";

/**
 * A real bcrypt hash of an unrelated string. Compared against when the email
 * does not exist so the response time does not reveal whether an account is
 * registered. It can never match a submitted password.
 */
const DUMMY_HASH =
  "$2b$12$jrOmvX28NaVzdlM4d03DJODeuTZ0Mw6NUDhaXgS47PT/8Q7L32jXK";

export interface AuthResult {
  admin: { id: string; email: string; name: string } | null;
  error: string | null;
  status: number;
}

/** Public admin profile (no password hash is ever selected). */
export async function getAdminById(id: string) {
  await connectToDatabase();
  return Admin.findById(id).select("email name").lean().exec();
}

/**
 * Verify credentials with MongoDB-backed brute-force protection.
 * Always returns the same generic message for bad email and bad password.
 */
export async function authenticateAdmin(
  email: string,
  password: string,
  ip: string
): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const attempt = await getLoginAttempt(normalizedEmail, ip);
  if (attempt?.lockUntil && attempt.lockUntil.getTime() > Date.now()) {
    return {
      admin: null,
      error: "Too many failed attempts. Please try again later.",
      status: 429,
    };
  }

  const admin = await getAdminForLogin(normalizedEmail);

  let passwordMatches = false;
  try {
    passwordMatches = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  } catch {
    passwordMatches = false;
  }

  if (!admin || !passwordMatches) {
    await recordFailedAttempt({ email: normalizedEmail, ip });
    return { admin: null, error: "Invalid credentials", status: 401 };
  }

  await resetAttempts(normalizedEmail, ip);
  return {
    admin: { id: admin._id.toString(), email: admin.email, name: admin.name },
    error: null,
    status: 200,
  };
}
