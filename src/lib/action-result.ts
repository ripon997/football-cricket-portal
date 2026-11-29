import { ZodError } from "zod";
import { unstable_rethrow } from "next/navigation";
import { AppError } from "@/lib/errors";

export type ActionResult<T = unknown> =
  | { success: true; data: T }
  | {
      success: false;
      error: string;
      status: number;
      fieldErrors?: Record<string, string>;
    };

export function actionFailure(error: unknown): Extract<ActionResult, { success: false }> {
  // Preserve framework control-flow errors (redirect, notFound, ...).
  unstable_rethrow(error);

  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_";
      fieldErrors[key] ??= issue.message;
    }
    return {
      success: false,
      error: "Validation failed",
      status: 400,
      fieldErrors,
    };
  }

  if (error instanceof AppError) {
    return { success: false, error: error.message, status: error.status };
  }

  console.error(
    "Unhandled server action error:",
    error instanceof Error ? error.message : "Unknown error"
  );
  return { success: false, error: "Internal server error", status: 500 };
}
