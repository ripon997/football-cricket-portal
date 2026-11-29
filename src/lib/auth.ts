import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { AppError, UnauthorizedError } from "@/lib/errors";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";

/**
 * Session handling.
 *
 * AUTH_SECRET must be present and at least 32 characters long. We never log or
 * return the value; the errors below only describe the requirement.
 */
function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is not defined");
  }
  if (secret.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters long");
  }
  return new TextEncoder().encode(secret);
}

export { SESSION_COOKIE_NAME };

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days
const IS_PRODUCTION = process.env.NODE_ENV === "production";

export interface Session {
  adminId: string;
  email: string;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: IS_PRODUCTION,
    path: "/",
  };
}

export async function createSession(adminId: string, email: string): Promise<void> {
  const token = await new SignJWT({ adminId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...cookieOptions(),
    maxAge: 0,
  });
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.adminId !== "string" || typeof payload.email !== "string") {
      return null;
    }
    return { adminId: payload.adminId, email: payload.email };
  } catch {
    // Expired, tampered with, or signed with another key: no session.
    return null;
  }
}

/**
 * The real authorization check. Call this in every Server Component, Server
 * Action and Route Handler that touches admin data. Any optimistic proxy
 * redirect is only a UX shortcut around this.
 */
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

/**
 * CSRF protection for cookie-authenticated mutations.
 *
 * Choice: require `Content-Type: application/json` and reject a mismatched
 * `Origin`, instead of a per-request CSRF token.
 *
 * Why it is safe enough:
 *   - A cross-site HTML form cannot send `application/json`; a cross-origin
 *     `fetch` with a JSON body is subject to a CORS preflight that we never
 *     approve, so the browser blocks it before it reaches us.
 *   - The session cookie is `sameSite=lax`, so it is not sent on cross-site
 *     POSTs at all.
 *   - The Origin check blocks same-site-but-different-origin attempts.
 *
 * Why not a token: there is no rendered form yet (admin UI is Phase 5). A JSON
 * API with sameSite=lax cookies plus these two checks is the standard
 * CSRF-safe baseline; a token can be layered on later without changing routes.
 */
export function assertMutationSafe(request: Request): void {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new AppError("Content-Type must be application/json", 400);
  }

  const origin = request.headers.get("origin");
  if (!origin) return;

  let expectedOrigin: string;
  try {
    const requestUrl = new URL(request.url);
    expectedOrigin = `${requestUrl.protocol}//${requestUrl.host}`;
  } catch {
    throw new AppError("Invalid request origin", 403);
  }
  if (origin !== expectedOrigin) {
    throw new AppError("Invalid request origin", 403);
  }
}

export { AppError, UnauthorizedError };
