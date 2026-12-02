/** Rightmost non-empty entry of an `X-Forwarded-For` header (the one the trusted proxy appended). */
export function clientIpFromForwardedFor(header: string | null): string {
  if (!header) return "unknown";
  const entries = header
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
  return entries.at(-1) ?? "unknown";
}
