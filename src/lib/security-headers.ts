// Security headers from specs/overview.md → "Security headers". Production builds only (D-37).

export type Header = { key: string; value: string };
export type HeaderRoute = { source: string; headers: Header[] };

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'", // no nonces, so pages stay static (D-29)
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

export function buildSecurityHeaders({ hsts }: { hsts: boolean }): Header[] {
  const headers: Header[] = [
    { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
  if (hsts) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" });
  }
  return headers;
}

/** `next dev` needs `'unsafe-eval'` for React Refresh, so headers apply to production builds only. */
export function securityHeaderRoutes(env: { NODE_ENV?: string; ALLOW_INDEXING?: string }): HeaderRoute[] {
  if (env.NODE_ENV !== "production") return [];
  return [{ source: "/:path*", headers: buildSecurityHeaders({ hsts: env.ALLOW_INDEXING === "true" }) }];
}
