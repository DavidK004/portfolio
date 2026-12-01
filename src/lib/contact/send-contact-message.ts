"use server";

import { headers } from "next/headers";
import { clientIpFromForwardedFor } from "@/lib/client-ip";
import { readContactConfig } from "./config";
import { handleContactSubmission } from "./handle-submission";
import { getContactRateLimiter } from "./runtime";
import { sendTelegramMessage } from "./telegram";
import type { ContactActionState } from "./types";

export async function sendContactMessage(
  _previousState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const config = readContactConfig(process.env);
  const clientIp = clientIpFromForwardedFor((await headers()).get("x-forwarded-for"));
  return handleContactSubmission(formData, {
    now: Date.now,
    clientIp,
    minSubmitMs: config.minSubmitMs,
    rateLimiter: getContactRateLimiter(config),
    deliver: async (text) => {
      if (config.telegram === null) {
        console.error("[contact] Telegram is not configured");
        return false;
      }
      return sendTelegramMessage({ ...config.telegram, text });
    },
  });
}
