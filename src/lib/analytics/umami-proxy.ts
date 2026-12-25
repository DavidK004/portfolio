import { clientIpFromForwardedFor } from "@/lib/client-ip";

export const SCRIPT_CACHE_SECONDS = 86_400;
export const SEND_BODY_LIMIT_BYTES = 16_384;
export const UPSTREAM_TIMEOUT_MS = 5_000;

type Route = "script" | "send";

type UmamiProxyOptions = {
  upstreamUrl: string;
  fetch: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
};

type CachedScript = { body: string; contentType: string; fetchedAt: number };

const NO_STORE = { "cache-control": "no-store" } as const;

function routeFor(method: string, path: string[]): Route | null {
  if (method === "GET" && path.length === 1 && path[0] === "script.js") return "script";
  if (method === "POST" && path.length === 2 && path[0] === "api" && path[1] === "send") return "send";
  return null;
}

/** Reads at most `limit` bytes of the request body; `null` when it is larger. */
async function readLimitedBody(request: Request, limit: number): Promise<Uint8Array | null> {
  const declared = request.headers.get("content-length");
  if (declared !== null && Number(declared) > limit) return null;
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export function createUmamiProxy(options: UmamiProxyOptions) {
  const { upstreamUrl, fetch: upstreamFetch, now = Date.now, timeoutMs = UPSTREAM_TIMEOUT_MS } = options;
  const baseUrl = upstreamUrl.replace(/\/+$/, "");
  let cachedScript: CachedScript | null = null;

  function upstreamHeaders(request: Request, extra: Record<string, string> = {}): Headers {
    const headers = new Headers(extra);
    const userAgent = request.headers.get("user-agent");
    if (userAgent) headers.set("user-agent", userAgent);
    const clientIp = clientIpFromForwardedFor(request.headers.get("x-forwarded-for"));
    if (clientIp !== "unknown") headers.set("x-forwarded-for", clientIp);
    return headers;
  }

  /** Returns the upstream response, or `null` on a thrown fetch, a timeout or a status of 500 or above (D-58). */
  async function callUpstream(url: string, init: RequestInit): Promise<Response | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await upstreamFetch(url, { ...init, signal: controller.signal });
      if (response.status >= 500) {
        // Release the socket now instead of waiting for GC.
        try {
          await response.body?.cancel();
        } catch {
          // The body is already unusable; nothing to release.
        }
        return null;
      }
      // Read inside the timeout window so a stalled body cannot hang the handler.
      return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: response.headers.get("content-type")
          ? { "content-type": response.headers.get("content-type") as string }
          : {},
      });
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function serveScript(request: Request): Promise<Response> {
    const cacheControl = `public, max-age=${SCRIPT_CACHE_SECONDS}`;
    if (cachedScript && now() - cachedScript.fetchedAt <= SCRIPT_CACHE_SECONDS * 1000) {
      return new Response(cachedScript.body, {
        headers: { "content-type": cachedScript.contentType, "cache-control": cacheControl },
      });
    }
    const upstream = await callUpstream(`${baseUrl}/script.js`, { method: "GET", headers: upstreamHeaders(request) });
    if (!upstream || upstream.status !== 200) {
      return upstream
        ? new Response(null, { status: upstream.status, headers: NO_STORE })
        : new Response(null, { status: 503, headers: NO_STORE });
    }
    const body = await upstream.text();
    const contentType = upstream.headers.get("content-type") ?? "application/javascript";
    cachedScript = { body, contentType, fetchedAt: now() };
    return new Response(body, { headers: { "content-type": contentType, "cache-control": cacheControl } });
  }

  async function serveSend(request: Request): Promise<Response> {
    const body = await readLimitedBody(request, SEND_BODY_LIMIT_BYTES);
    if (body === null) return new Response(null, { status: 413, headers: NO_STORE });
    const upstream = await callUpstream(`${baseUrl}/api/send`, {
      method: "POST",
      headers: upstreamHeaders(request, { "content-type": "application/json" }),
      body: body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) as ArrayBuffer,
    });
    if (!upstream) return new Response(null, { status: 204, headers: NO_STORE });
    const headers: Record<string, string> = { ...NO_STORE };
    const contentType = upstream.headers.get("content-type");
    if (contentType) headers["content-type"] = contentType;
    return new Response(await upstream.arrayBuffer(), { status: upstream.status, headers });
  }

  return async function proxy(request: Request, path: string[]): Promise<Response> {
    const route = routeFor(request.method, path);
    if (route === "script") return serveScript(request);
    if (route === "send") return serveSend(request);
    return new Response(null, { status: 404, headers: NO_STORE });
  };
}
