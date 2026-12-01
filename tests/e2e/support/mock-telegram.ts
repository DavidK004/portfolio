import type { APIRequestContext } from "@playwright/test";
import { MOCK_SERVER_URL } from "../../mock-server/config.ts";

export type TelegramBehavior = { mode: "ok" | "error" | "hang"; delayMs?: number };

export async function resetMock(request: APIRequestContext): Promise<void> {
  await request.post(`${MOCK_SERVER_URL}/__mock/reset`);
}

export async function setTelegramBehavior(request: APIRequestContext, behavior: TelegramBehavior): Promise<void> {
  await request.post(`${MOCK_SERVER_URL}/__mock/telegram/behavior`, { data: behavior });
}

export async function telegramRequests(
  request: APIRequestContext,
): Promise<{ path: string; body: Record<string, unknown> }[]> {
  const response = await request.get(`${MOCK_SERVER_URL}/__mock/telegram/requests`);
  return (await response.json()) as { path: string; body: Record<string, unknown> }[];
}
