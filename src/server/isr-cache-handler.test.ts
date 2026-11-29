import { describe, expect, test } from "vitest";
import { isNotFoundCacheEntry } from "./isr-cache-handler.ts";

// Shapes as Next 16.4 passes them to `cacheHandler.set` (response-cache/types.d.ts, checked against a real 404 entry).
function appPage(status: number | undefined) {
  return {
    kind: "APP_PAGE",
    html: "<!DOCTYPE html>…",
    rscData: undefined,
    headers: { "x-next-cache-tags": "_N_T_/layout" },
    postponed: undefined,
    status,
    segmentData: new Map<string, Buffer>(),
  } as const;
}

describe("isNotFoundCacheEntry", () => {
  test("DETAIL-01: a 404 page response is a not-found entry", () => {
    expect(isNotFoundCacheEntry(appPage(404))).toBe(true);
  });

  test("DETAIL-01: a 404 Pages Router or route handler response is a not-found entry", () => {
    expect(isNotFoundCacheEntry({ kind: "PAGES", html: "", pageData: {}, headers: undefined, status: 404 })).toBe(true);
    expect(isNotFoundCacheEntry({ kind: "APP_ROUTE", body: Buffer.from(""), headers: {}, status: 404 })).toBe(true);
  });

  test("DETAIL-01: a 200 page response, or one without a status, is kept", () => {
    expect(isNotFoundCacheEntry(appPage(200))).toBe(false);
    expect(isNotFoundCacheEntry(appPage(undefined))).toBe(false);
  });

  test("DETAIL-01: images, redirects and empty entries are kept", () => {
    expect(
      isNotFoundCacheEntry({
        kind: "IMAGE",
        etag: "etag",
        upstreamEtag: "upstream",
        buffer: Buffer.from(""),
        extension: "webp",
      }),
    ).toBe(false);
    expect(isNotFoundCacheEntry({ kind: "REDIRECT", props: {} })).toBe(false);
    expect(isNotFoundCacheEntry(null)).toBe(false);
  });
});
