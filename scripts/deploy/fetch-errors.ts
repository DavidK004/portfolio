// Global fetch rejects with TypeError("fetch failed"); the useful part (ECONNREFUSED, a TLS code, …) is in `cause.code`.
export function describeFetchError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? `${error.message} (${code})` : error.message;
}
