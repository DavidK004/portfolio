import { describe, expect, it } from "vitest";
import { readContactConfig } from "./config";

describe("readContactConfig", () => {
  it("CONTACT-11: defaults when the environment is empty", () => {
    expect(readContactConfig({})).toEqual({
      telegram: null,
      rateLimitMax: 5,
      rateLimitWindowMs: 3_600_000,
      minSubmitMs: 3000,
    });
  });

  it("CONTACT-12: telegram needs a token and a chat id, with a default base URL", () => {
    const config = readContactConfig({ TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "c" });
    expect(config.telegram).toEqual({ baseUrl: "https://api.telegram.org", token: "t", chatId: "c" });
    expect(readContactConfig({ TELEGRAM_BOT_TOKEN: "", TELEGRAM_CHAT_ID: "c" }).telegram).toBeNull();
    expect(readContactConfig({ TELEGRAM_BOT_TOKEN: "t" }).telegram).toBeNull();
    const custom = readContactConfig({
      TELEGRAM_BOT_TOKEN: "t",
      TELEGRAM_CHAT_ID: "c",
      TELEGRAM_API_BASE_URL: "http://127.0.0.1:9",
    });
    expect(custom.telegram?.baseUrl).toBe("http://127.0.0.1:9");
  });

  it("CONTACT-10: CONTACT_MIN_SUBMIT_MS allows 0", () => {
    expect(readContactConfig({ CONTACT_MIN_SUBMIT_MS: "0" }).minSubmitMs).toBe(0);
    expect(readContactConfig({ CONTACT_MIN_SUBMIT_MS: "-1" }).minSubmitMs).toBe(3000);
  });

  it("CONTACT-11: invalid rate limit values fall back; the window is in seconds", () => {
    for (const value of ["0", "abc", "-1"]) {
      expect(readContactConfig({ CONTACT_RATE_LIMIT_MAX: value }).rateLimitMax).toBe(5);
    }
    expect(readContactConfig({ CONTACT_RATE_LIMIT_MAX: "2" }).rateLimitMax).toBe(2);
    expect(readContactConfig({ CONTACT_RATE_LIMIT_WINDOW_SECONDS: "60" }).rateLimitWindowMs).toBe(60_000);
  });
});
