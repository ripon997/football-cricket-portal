import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export interface ValidationIssue {
  path: string;
  message: string;
}

export function apiError(
  message: string,
  status: number,
  details?: ValidationIssue[]
) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * Convert any thrown value into a JSON error response.
 *
 * Rules:
 *   - Zod validation failures -> 400 with per-field details (never a stack).
 *   - AppError -> its own status/message.
 *   - MongoDB duplicate key -> 409.
 *   - Anything else -> generic 500. The internal message is logged server-side
 *     only (no stack trace, no request body, no env values) and never returned.
 */
export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    const details: ValidationIssue[] = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return apiError("Validation failed", 400, details);
  }

  if (error instanceof AppError) {
    return apiError(error.message, error.status);
  }

  if (isDuplicateKeyError(error)) {
    return apiError("Resource already exists", 409);
  }

  console.error(
    "Unhandled route error:",
    error instanceof Error ? error.message : "Unknown error"
  );
  return apiError("Internal server error", 500);
}

/**
 * Wrap a Route Handler so thrown errors become correct JSON responses.
 *
 * The generic context type preserves Next.js 16's async `params` signature, so
 * dynamic routes keep their `{ params: Promise<{ id: string }> }` typing.
 */
export function withRoute<Context>(
  handler: (request: Request, context: Context) => Promise<Response>
) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Let Next.js handle its own control-flow errors (render bailouts,
      // redirects, notFound) instead of turning them into 500 responses.
      unstable_rethrow(error);
      return toErrorResponse(error);
    }
  };
}
