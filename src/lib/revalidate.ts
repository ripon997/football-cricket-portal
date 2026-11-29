import { revalidatePath, revalidateTag } from "next/cache";
import { MATCHES_TAG } from "@/lib/cache-tags";

/**
 * Invalidate match data after a create/update/delete.
 *
 * The tag covers the cached public listing and tournament options (see
 * services/match.service.ts); the path covers the rendered schedule page.
 * `expire: 0` makes the next read blocking, so an admin edit is visible
 * immediately.
 */
export function revalidateMatchData(): void {
  revalidateTag(MATCHES_TAG, { expire: 0 });
  revalidatePath("/");
}
