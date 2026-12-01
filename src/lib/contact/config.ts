import "server-only";

export type ContactConfig = {
  telegram: { baseUrl: string; token: string; chatId: string } | null;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  minSubmitMs: number;
};

const DEFAULT_TELEGRAM_BASE_URL = "https://api.telegram.org";
const DEFAULT_RATE_LIMIT_MAX = 5;
const DEFAULT_RATE_LIMIT_WINDOW_SECONDS = 3600;
const DEFAULT_MIN_SUBMIT_MS = 3000;

function readInteger(value: string | undefined, fallback: number, minimum: number): number {
  if (value === undefined || !/^\d+$/.test(value.trim())) return fallback;
  const parsed = Number(value.trim());
  return Number.isSafeInteger(parsed) && parsed >= minimum ? parsed : fallback;
}

export function readContactConfig(env: Record<string, string | undefined>): ContactConfig {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  const baseUrl = env.TELEGRAM_API_BASE_URL?.trim() || DEFAULT_TELEGRAM_BASE_URL;
  return {
    telegram: token && chatId ? { baseUrl, token, chatId } : null,
    rateLimitMax: readInteger(env.CONTACT_RATE_LIMIT_MAX, DEFAULT_RATE_LIMIT_MAX, 1),
    rateLimitWindowMs: readInteger(env.CONTACT_RATE_LIMIT_WINDOW_SECONDS, DEFAULT_RATE_LIMIT_WINDOW_SECONDS, 1) * 1000,
    minSubmitMs: readInteger(env.CONTACT_MIN_SUBMIT_MS, DEFAULT_MIN_SUBMIT_MS, 0),
  };
}
