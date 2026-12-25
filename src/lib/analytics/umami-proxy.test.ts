import { afterEach, describe, expect, it, vi } from "vitest";
import { createUmamiProxy, SCRIPT_CACHE_SECONDS, SEND_BODY_LIMIT_BYTES, UPSTREAM_TIMEOUT_MS } from "./umami-proxy";

const UPSTREAM = "http://umami.test";
const DAY_MS = SCRIPT_CACHE_SECONDS * 1000;

type Call = { url: string; init: RequestInit | undefined };

function recordingFetch(respond: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return respond();
  }) as unknown as typeof fetch;
  return { calls, fetchMock };
}

function scriptResponse() {
  return new Response("console.log(1)", { status: 200, headers: { "content-type": "application/javascript" } });
}

function headerOf(call: Call | undefined, name: string): string | null {
  return new Headers(call?.init?.headers).get(name);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("umami proxy", () => {
  it("ANALYTICS-03: GET script.js is fetched upstream with User-Agent and the rightmost client IP, and cached for a day", async () => {
    const { calls, fetchMock } = recordingFetch(scriptResponse);
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const response = await proxy(
      new Request("http://site.test/stats/script.js", {
        headers: {
          "user-agent": "TestAgent/1",
          "x-forwarded-for": "1.1.1.1, 9.9.9.9",
          cookie: "a=b",
          authorization: "Bearer x",
        },
      }),
      ["script.js"],
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/javascript");
    expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
    expect(await response.text()).toBe("console.log(1)");
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("http://umami.test/script.js");
    expect(headerOf(calls[0], "user-agent")).toBe("TestAgent/1");
    expect(headerOf(calls[0], "x-forwarded-for")).toBe("9.9.9.9");
    expect(headerOf(calls[0], "cookie")).toBeNull();
    expect(headerOf(calls[0], "authorization")).toBeNull();
  });

  it("ANALYTICS-03: no X-Forwarded-For is sent when the client IP is unknown", async () => {
    const { calls, fetchMock } = recordingFetch(scriptResponse);
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    await proxy(new Request("http://site.test/stats/script.js"), ["script.js"]);
    expect(headerOf(calls[0], "x-forwarded-for")).toBeNull();
  });

  it("ANALYTICS-03: the script is served from memory for 24 h, then fetched again", async () => {
    let now = 1_000_000;
    const { calls, fetchMock } = recordingFetch(scriptResponse);
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock, now: () => now });
    const request = () => new Request("http://site.test/stats/script.js");
    await proxy(request(), ["script.js"]);
    now += DAY_MS;
    const cached = await proxy(request(), ["script.js"]);
    expect(await cached.text()).toBe("console.log(1)");
    expect(cached.headers.get("cache-control")).toBe("public, max-age=86400");
    expect(calls).toHaveLength(1);
    now += 1;
    await proxy(request(), ["script.js"]);
    expect(calls).toHaveLength(2);
  });

  it("ANALYTICS-03: POST api/send forwards the body unchanged and returns the upstream status and body", async () => {
    const { calls, fetchMock } = recordingFetch(
      () => new Response('{"ok":1}', { status: 200, headers: { "content-type": "application/json" } }),
    );
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const body = JSON.stringify({ type: "event", payload: { name: "cv-open" } });
    const response = await proxy(
      new Request("http://site.test/stats/api/send", {
        method: "POST",
        body,
        headers: {
          "content-type": "text/plain",
          "user-agent": "UA",
          "x-forwarded-for": "1.1.1.1, 9.9.9.9",
          cookie: "a=b",
        },
      }),
      ["api", "send"],
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('{"ok":1}');
    expect(calls[0].url).toBe("http://umami.test/api/send");
    expect(calls[0].init?.method).toBe("POST");
    expect(new TextDecoder().decode(calls[0].init?.body as ArrayBuffer)).toBe(body);
    expect(headerOf(calls[0], "content-type")).toBe("application/json");
    expect(headerOf(calls[0], "x-forwarded-for")).toBe("9.9.9.9");
    expect(headerOf(calls[0], "cookie")).toBeNull();
  });

  it.each([
    ["GET", []],
    ["POST", ["api", "send", "x"]],
    ["GET", ["..", "script.js"]],
    ["GET", ["script.js", "extra"]],
    ["POST", ["API", "send"]],
    ["POST", ["script.js"]],
    ["GET", ["api", "send"]],
    ["PUT", ["script.js"]],
    ["PUT", ["api", "send"]],
    ["DELETE", ["api", "send"]],
    ["OPTIONS", ["api", "send"]],
    ["HEAD", ["script.js"]],
  ])("ANALYTICS-03: %s %j is a 404 and never reaches upstream", async (method, path) => {
    const { calls, fetchMock } = recordingFetch(scriptResponse);
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const response = await proxy(
      new Request("http://site.test/stats/x", {
        method,
        body: method === "GET" || method === "HEAD" ? undefined : "{}",
      }),
      path,
    );
    expect(response.status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  it("ANALYTICS-03: a throwing upstream gives 204 for send and an uncached 503 for the script", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("down");
    }) as unknown as typeof fetch;
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const send = await proxy(new Request("http://site.test/stats/api/send", { method: "POST", body: "{}" }), [
      "api",
      "send",
    ]);
    expect(send.status).toBe(204);
    expect(send.headers.get("cache-control")).toBe("no-store");
    const script = await proxy(new Request("http://site.test/stats/script.js"), ["script.js"]);
    expect(script.status).toBe(503);
    expect(script.headers.get("cache-control")).toBe("no-store");
  });

  it("ANALYTICS-03: an upstream 5xx body is cancelled so the socket is released", async () => {
    const cancel = vi.fn(async () => undefined);
    const body = new ReadableStream({ cancel });
    const { fetchMock } = recordingFetch(() => new Response(body, { status: 502 }));
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    await proxy(new Request("http://site.test/stats/api/send", { method: "POST", body: "{}" }), ["api", "send"]);
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("ANALYTICS-03: an upstream 502 gives 204 for send and 503 for the script, and is not cached", async () => {
    const { calls, fetchMock } = recordingFetch(() => new Response("bad gateway", { status: 502 }));
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const send = await proxy(new Request("http://site.test/stats/api/send", { method: "POST", body: "{}" }), [
      "api",
      "send",
    ]);
    expect(send.status).toBe(204);
    const script = await proxy(new Request("http://site.test/stats/script.js"), ["script.js"]);
    expect(script.status).toBe(503);
    expect(script.headers.get("cache-control")).toBe("no-store");
    await proxy(new Request("http://site.test/stats/script.js"), ["script.js"]);
    expect(calls.filter((call) => call.url.endsWith("/script.js"))).toHaveLength(2);
  });

  it("ANALYTICS-03: an upstream 4xx on send is passed through", async () => {
    const { fetchMock } = recordingFetch(
      () => new Response("{}", { status: 400, headers: { "content-type": "application/json" } }),
    );
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const response = await proxy(new Request("http://site.test/stats/api/send", { method: "POST", body: "{}" }), [
      "api",
      "send",
    ]);
    expect(response.status).toBe(400);
  });

  it("ANALYTICS-03: an upstream that never answers is cut off after the timeout (204 send, 503 script)", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(
      (_input: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    ) as unknown as typeof fetch;
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const pendingSend = proxy(new Request("http://site.test/stats/api/send", { method: "POST", body: "{}" }), [
      "api",
      "send",
    ]);
    const pendingScript = proxy(new Request("http://site.test/stats/script.js"), ["script.js"]);
    await vi.advanceTimersByTimeAsync(UPSTREAM_TIMEOUT_MS + 1);
    expect((await pendingSend).status).toBe(204);
    expect((await pendingScript).status).toBe(503);
  });

  it("ANALYTICS-03: upstream Set-Cookie and Access-Control-* headers never reach the browser", async () => {
    const upstreamHeaders = {
      "content-type": "application/json",
      "set-cookie": "session=1",
      "access-control-allow-origin": "*",
      "x-powered-by": "umami",
    };
    const sendProxy = createUmamiProxy({
      upstreamUrl: UPSTREAM,
      fetch: recordingFetch(() => new Response("{}", { status: 200, headers: upstreamHeaders })).fetchMock,
    });
    const send = await sendProxy(new Request("http://site.test/stats/api/send", { method: "POST", body: "{}" }), [
      "api",
      "send",
    ]);
    const scriptProxy = createUmamiProxy({
      upstreamUrl: UPSTREAM,
      fetch: recordingFetch(
        () =>
          new Response("x", { status: 200, headers: { ...upstreamHeaders, "content-type": "application/javascript" } }),
      ).fetchMock,
    });
    const script = await scriptProxy(new Request("http://site.test/stats/script.js"), ["script.js"]);
    for (const response of [send, script]) {
      expect(response.headers.get("set-cookie")).toBeNull();
      expect(response.headers.get("access-control-allow-origin")).toBeNull();
      expect(response.headers.get("x-powered-by")).toBeNull();
    }
  });

  it("ANALYTICS-03: a send body over 16 KiB is rejected with 413 and never forwarded", async () => {
    const { calls, fetchMock } = recordingFetch(scriptResponse);
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const declared = await proxy(
      new Request("http://site.test/stats/api/send", {
        method: "POST",
        body: "{}",
        headers: { "content-length": "20000" },
      }),
      ["api", "send"],
    );
    expect(declared.status).toBe(413);
    const oversize = "a".repeat(20_000);
    const undeclared = await proxy(new Request("http://site.test/stats/api/send", { method: "POST", body: oversize }), [
      "api",
      "send",
    ]);
    expect(undeclared.status).toBe(413);
    expect(calls).toHaveLength(0);
  });

  it("ANALYTICS-03: a send body of exactly 16 KiB is accepted", async () => {
    const { calls, fetchMock } = recordingFetch(() => new Response("{}", { status: 200 }));
    const proxy = createUmamiProxy({ upstreamUrl: UPSTREAM, fetch: fetchMock });
    const response = await proxy(
      new Request("http://site.test/stats/api/send", { method: "POST", body: "a".repeat(SEND_BODY_LIMIT_BYTES) }),
      ["api", "send"],
    );
    expect(response.status).toBe(200);
    expect(calls).toHaveLength(1);
  });
});
