import "server-only";
import type { ContactValues } from "./types";

type SendTelegramMessageOptions = {
  baseUrl: string;
  token: string;
  chatId: string;
  text: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

export function formatTelegramText(message: ContactValues, sentAt: Date): string {
  return [
    "📬 New portfolio message",
    `Name: ${message.name}`,
    `Email: ${message.email}`,
    `Sent: ${sentAt.toISOString()}`,
    "",
    message.message,
  ].join("\n");
}

// Never log the token, the URL (it contains the token) or the message text.
export async function sendTelegramMessage({
  baseUrl,
  token,
  chatId,
  text,
  fetchImpl = fetch,
  timeoutMs = 10_000,
}: SendTelegramMessageOptions): Promise<boolean> {
  try {
    const response = await fetchImpl(`${baseUrl.replace(/\/+$/, "")}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Release the connection without reading the body (it is never logged).
    await response.body?.cancel().catch(() => undefined);
    if (response.ok) return true;
    console.error("[contact] Telegram sendMessage failed", { reason: "http", status: response.status });
    return false;
  } catch (error) {
    const reason = error instanceof DOMException && error.name === "TimeoutError" ? "timeout" : "network";
    console.error("[contact] Telegram sendMessage failed", { reason });
    return false;
  }
}
