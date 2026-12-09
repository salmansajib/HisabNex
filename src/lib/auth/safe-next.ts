/**
 * Where to go after signing in. Only same-site paths are allowed, so a link
 * like /login?next=https://evil.example can't send the user off-site.
 */
export function safeNext(value: unknown, fallback = "/dashboard") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
