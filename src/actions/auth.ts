"use server";

import { headers } from "next/headers";
import { loginSchema } from "@/validations/login";
import { authenticateAdmin } from "@/services/admin.service";
import { createSession, destroySession } from "@/lib/auth";
import { actionFailure, type ActionResult } from "@/lib/action-result";

export interface AdminIdentity {
  id: string;
  email: string;
  name: string;
}

async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headerStore.get("x-real-ip") ?? "unknown";
}

export async function adminLoginAction(
  input: unknown
): Promise<ActionResult<{ admin: AdminIdentity }>> {
  try {
    const { email, password } = loginSchema.parse(input);
    const result = await authenticateAdmin(email, password, await getClientIp());

    if (!result.admin) {
      return {
        success: false,
        error: result.error ?? "Invalid credentials",
        status: result.status,
      };
    }

    await createSession(result.admin.id, result.admin.email);
    return { success: true, data: { admin: result.admin } };
  } catch (error) {
    return actionFailure(error);
  }
}

export async function adminLogoutAction(): Promise<ActionResult<null>> {
  try {
    await destroySession();
    return { success: true, data: null };
  } catch (error) {
    return actionFailure(error);
  }
}
