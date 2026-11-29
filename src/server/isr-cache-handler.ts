// The ISR cache handler (`cacheHandler` in next.config.ts, D-47). Next's default filesystem cache, except that
// not-found responses are never stored: an unknown /projects/<slug> renders at request time, and the default handler
// would write every such 404 to disk, so random slugs could fill it. Next also remembers each response's cache control
// in a process-wide map before it calls `set`; that entry is dropped too, so random slugs can't grow memory either.
// Cache plumbing, not a request endpoint.
// Loaded by plain Node at runtime (type stripping), so it imports only Node built-ins and Next's own modules.
import { createRequire } from "node:module";
import type DefaultFileSystemCache from "next/dist/server/lib/incremental-cache/file-system-cache.js";

// A CommonJS module whose class is `exports.default`; Node's ESM default import would return the whole exports object.
const requireFromHere = createRequire(import.meta.url);
const { default: FileSystemCache } = requireFromHere("next/dist/server/lib/incremental-cache/file-system-cache.js") as {
  default: typeof DefaultFileSystemCache;
};
// The `.external` module is never bundled, so this is the same instance (and static map) that IncrementalCache uses.
const { SharedCacheControls } = requireFromHere(
  "next/dist/server/lib/incremental-cache/shared-cache-controls.external.js",
) as { SharedCacheControls: { cacheControls: Map<string, unknown> } };

type CacheSetArguments = Parameters<DefaultFileSystemCache["set"]>;

const NOT_FOUND_STATUS = 404;

/** True for a cached response (page, route handler) whose HTTP status is 404. Images, redirects and fetches have none. */
export function isNotFoundCacheEntry(data: object | null): boolean {
  return data !== null && "status" in data && data.status === NOT_FOUND_STATUS;
}

export default class IsrCacheHandler extends FileSystemCache {
  async set(...[key, data, context]: CacheSetArguments): Promise<void> {
    if (isNotFoundCacheEntry(data)) {
      // IncrementalCache.set stores the cache control under this same storage key just before calling the handler.
      SharedCacheControls.cacheControls.delete(key);
      return;
    }
    await super.set(key, data, context);
  }
}
