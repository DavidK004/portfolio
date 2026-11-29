import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import IsrCacheHandler, { isNotFoundCacheEntry } from "./isr-cache-handler.ts";

// Next's own modules, loaded the way the handler loads them, so the test sees the same static cache-control map.
const requireFromHere = createRequire(import.meta.url);
const { IncrementalCache } = requireFromHere("next/dist/server/lib/incremental-cache/index.js") as {
  IncrementalCache: new (options: object) => {
    set(pathname: string, data: object, context: object): Promise<void>;
  };
};
const { SharedCacheControls } = requireFromHere(
  "next/dist/server/lib/incremental-cache/shared-cache-controls.external.js",
) as { SharedCacheControls: { cacheControls: Map<string, unknown> } };
const { getRouteCacheKey } = requireFromHere("next/dist/server/lib/route-cache-key.js") as {
  getRouteCacheKey(pathname: string, owner: object): string;
};
const { nodeFs } = requireFromHere("next/dist/server/lib/node-fs-methods.js") as { nodeFs: object };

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
  test("DETAIL-01, DETAIL-12: a 404 page response is a not-found entry", () => {
    expect(isNotFoundCacheEntry(appPage(404))).toBe(true);
  });

  test("DETAIL-01, DETAIL-12: a 404 Pages Router or route handler response is a not-found entry", () => {
    expect(isNotFoundCacheEntry({ kind: "PAGES", html: "", pageData: {}, headers: undefined, status: 404 })).toBe(true);
    expect(isNotFoundCacheEntry({ kind: "APP_ROUTE", body: Buffer.from(""), headers: {}, status: 404 })).toBe(true);
  });

  test("DETAIL-01, DETAIL-12: a 200 page response, or one without a status, is kept", () => {
    expect(isNotFoundCacheEntry(appPage(200))).toBe(false);
    expect(isNotFoundCacheEntry(appPage(undefined))).toBe(false);
  });

  test("DETAIL-01, DETAIL-12: images, redirects and empty entries are kept", () => {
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

describe("IsrCacheHandler", () => {
  // The owner of /projects/[slug] responses, as Next derives it from the route definition (route-cache-key.js).
  const route = { kind: "APP_PAGE", sourceRoute: "/projects/[slug]/page" };
  const cacheControl = { revalidate: false, expire: undefined };
  let serverDistDir: string;
  let incrementalCache: InstanceType<typeof IncrementalCache>;

  beforeEach(() => {
    serverDistDir = mkdtempSync(join(tmpdir(), "isr-cache-handler-"));
    // The options next-server passes, minus the ones that don't apply outside a request (route-module.js).
    incrementalCache = new IncrementalCache({
      fs: nodeFs,
      dev: false,
      requestHeaders: {},
      minimalMode: false,
      serverDistDir,
      flushToDisk: false,
      previewProps: { previewModeId: "preview", previewModeSigningKey: "", previewModeEncryptionKey: "" },
      prerenderManifest: { version: 4, routes: {}, dynamicRoutes: {}, notFoundRoutes: [], preview: {} },
      CurCacheHandler: IsrCacheHandler,
    });
  });

  afterEach(() => {
    SharedCacheControls.cacheControls.clear();
    rmSync(serverDistDir, { recursive: true, force: true });
  });

  // IncrementalCache.set records the cache control under the storage key before it calls the handler, in a static map
  // with no bound; an attacker-chosen slug would otherwise grow it by one entry per request (D-47).
  test("DETAIL-01, DETAIL-12: a 404 set leaves no cache-control entry for its key", async () => {
    await incrementalCache.set("/projects/does-not-exist", appPage(404), { route, cacheControl });
    expect(SharedCacheControls.cacheControls.has(getRouteCacheKey("/projects/does-not-exist", route))).toBe(false);
    expect(SharedCacheControls.cacheControls.size).toBe(0);
  });

  test("DETAIL-01, DETAIL-12: a 200 set keeps its cache-control entry", async () => {
    await incrementalCache.set("/projects/portfolio", appPage(200), { route, cacheControl });
    expect(SharedCacheControls.cacheControls.get(getRouteCacheKey("/projects/portfolio", route))).toEqual(cacheControl);
  });
});
