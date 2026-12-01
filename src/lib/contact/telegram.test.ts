import { afterEach, describe, expect, it, vi } from "vitest";
import { formatTelegramText, sendTelegramMessage } from "./telegram";

const TOKEN = "T0K3N";
const TEXT = "secret message body";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("formatTelegramText", () => {
  it("CONTACT-12: format, UTC ISO time, verbatim input, length bound", () => {
    const text = formatTelegramText(
      { name: "Jo <b>", email: "jo@x.io", message: "Hi *there* & _you_" },
      new Date(Date.UTC(2026, 11, 1, 9, 5, 7)),
    );
    expect(text).toBe(
      "📬 New portfolio message\nName: Jo <b>\nEmail: jo@x.io\nSent: 2026-12-01T09:05:07.000Z\n\nHi *there* & _you_",
    );
    const longest = formatTelegramText(
      { name: "n".repeat(100), email: "e".repeat(254), message: "m".repeat(2000) },
      new Date(0),
    );
    expect(longest.length).toBeLessThanOrEqual(4096);
  });
});

describe("sendTelegramMessage", () => {
  it("CONTACT-12: sendMessage request shape", async () => {
    const response = new Response("{}", { status: 200 });
    const fetchImpl = vi.fn<typeof fetch>(async () => response);
    const result = await sendTelegramMessage({
      baseUrl: "http://mock/",
      token: TOKEN,
      chatId: "42",
      text: TEXT,
      fetchImpl,
    });
    expect(result).toBe(true);
    // The body is released (cancelled), never read.
    expect(response.bodyUsed).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("http://mock/botT0K3N/sendMessage");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("content-type")).toContain("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({
      chat_id: "42",
      text: TEXT,
      disable_web_page_preview: true,
    });
  });

  it("CONTACT-08: failures return false and never log the token or the text", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const never: typeof fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    const cases: Array<[typeof fetch, string]> = [
      [async () => new Response("{}", { status: 500 }), "http"],
      [
        async () => {
          throw new TypeError(`fetch failed http://x/bot${TOKEN}/sendMessage ${TEXT}`);
        },
        "network",
      ],
      [never, "timeout"],
    ];
    for (const [fetchImpl, reason] of cases) {
      logged.mockClear();
      const result = await sendTelegramMessage({
        baseUrl: "http://mock",
        token: TOKEN,
        chatId: "42",
        text: TEXT,
        fetchImpl,
        timeoutMs: 20,
      });
      expect(result).toBe(false);
      expect(logged).toHaveBeenCalledTimes(1);
      const serialized = logged.mock.calls
        .flat()
        .map((argument) => JSON.stringify(argument) + String(argument))
        .join(" ");
      expect(serialized).not.toContain(TOKEN);
      expect(serialized).not.toContain(TEXT);
      expect(serialized).toContain(reason);
    }
  });
});
