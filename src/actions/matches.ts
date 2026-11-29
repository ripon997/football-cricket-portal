"use server";

import { createMatchSchema, updateMatchSchema } from "@/validations/match";
import { createMatch, deleteMatch, updateMatch } from "@/services/match.service";
import type { MatchDTO } from "@/lib/serializers/match";
import { requireAdmin } from "@/lib/auth";
import { revalidateMatchData } from "@/lib/revalidate";
import { actionFailure, type ActionResult } from "@/lib/action-result";

/**
 * Server Actions reuse the exact same schema and service functions as the Route
 * Handlers, so validation and persistence rules exist in one place. CSRF is
 * handled by Next.js's built-in Server Action origin check (these actions are
 * only invoked through the framework's action protocol).
 */
async function runAdminMutation<T>(operation: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    await requireAdmin();
    const data = await operation();
    revalidateMatchData();
    return { success: true, data };
  } catch (error) {
    return actionFailure(error);
  }
}

export async function adminCreateMatchAction(
  input: unknown
): Promise<ActionResult<MatchDTO>> {
  return runAdminMutation(async () => {
    const data = createMatchSchema.parse(input);
    return createMatch(data);
  });
}

export async function adminUpdateMatchAction(
  id: string,
  input: unknown
): Promise<ActionResult<MatchDTO | null>> {
  return runAdminMutation(async () => {
    const data = updateMatchSchema.parse(input);
    return updateMatch(id, data);
  });
}

export async function adminDeleteMatchAction(
  id: string
): Promise<ActionResult<MatchDTO | null>> {
  return runAdminMutation(async () => deleteMatch(id));
}
