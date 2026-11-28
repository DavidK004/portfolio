import { describe, expect, test } from "vitest";
import { buildSecurityHeaders, securityHeaderRoutes } from "./security-headers";

const CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'";

const asMap = (headers: Array<{ key: string; value: string }>) =>
  Object.fromEntries(headers.map(({ key, value }) => [key, value]));

describe("security headers", () => {
  test("OPS-07: production headers match the spec", () => {
    expect(asMap(buildSecurityHeaders({ hsts: false }))).toEqual({
      "Content-Security-Policy": CSP,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    });
  });

  test("OPS-07: HSTS is added only when enabled", () => {
    expect(asMap(buildSecurityHeaders({ hsts: true }))["Strict-Transport-Security"]).toBe(
      "max-age=31536000; includeSubDomains",
    );
  });

  test("OPS-07: production applies the headers to every path", () => {
    const routes = securityHeaderRoutes({ NODE_ENV: "production", ALLOW_INDEXING: "true" });
    expect(routes).toHaveLength(2); // deliberate failure to prove the CI gate (reverted next commit)
    expect(routes[0].source).toBe("/:path*");
    expect(asMap(routes[0].headers)["Strict-Transport-Security"]).toBe("max-age=31536000; includeSubDomains");
  });

  test("OPS-07: no headers outside production (dev needs eval for React Refresh)", () => {
    expect(securityHeaderRoutes({ NODE_ENV: "development", ALLOW_INDEXING: "true" })).toEqual([]);
  });

  test.each(["TRUE", "1", "", undefined])("OPS-07: ALLOW_INDEXING=%s does not enable HSTS", (value) => {
    const [route] = securityHeaderRoutes({ NODE_ENV: "production", ALLOW_INDEXING: value });
    expect(asMap(route.headers)).not.toHaveProperty("Strict-Transport-Security");
  });
});
