/**
 * Restrict a `next` redirect target to an internal path.
 *
 * Open redirects are a real risk on login pages: `?next=https://evil.example`
 * or the protocol-relative `//evil.example` would send a freshly authenticated
 * admin off-site. Only a single leading slash is accepted, and backslashes /
 * control characters (which some browsers normalise into `//`) are rejected.
 */
export function safeNextPath(value: unknown, fallback = "/admin/dashboard"): string {
  if (typeof value !== "string") return fallback;

  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  if (trimmed.includes("://")) return fallback;

  return trimmed;
}
