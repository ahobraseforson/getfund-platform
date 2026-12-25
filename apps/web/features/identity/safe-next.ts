/**
 * Sanitise a post-login redirect target to a same-site path.
 * Prevents open redirects like `?next=https://evil.example` or `?next=//evil.example`.
 */
export function safeNext(next: string | null | undefined, fallback = "/app"): string {
  if (!next) return fallback;
  let value: string;
  try {
    value = decodeURIComponent(next).trim();
  } catch {
    return fallback;
  }
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  // Resolve against a dummy origin; anything that escapes it is rejected.
  const url = new URL(value, "https://local.invalid");
  if (url.origin !== "https://local.invalid") return fallback;
  if (url.pathname.startsWith("/auth/") || url.pathname === "/signin") return fallback;
  return url.pathname + url.search + url.hash;
}
