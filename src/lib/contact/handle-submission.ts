import type { RateLimiter } from "./rate-limiter";
import { validateContact } from "./schema";
import { formatTelegramText } from "./telegram";
import type { ContactActionState, ContactValues } from "./types";

export type ContactDependencies = {
  now: () => number;
  clientIp: string;
  minSubmitMs: number;
  rateLimiter: RateLimiter;
  deliver: (text: string) => Promise<boolean>;
};

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function handleContactSubmission(
  formData: FormData,
  dependencies: ContactDependencies,
): Promise<ContactActionState> {
  const values: ContactValues = {
    name: readField(formData, "name"),
    email: readField(formData, "email"),
    message: readField(formData, "message"),
  };
  const result = validateContact(values);
  if (!result.success) return { status: "invalid", fieldErrors: result.fieldErrors, values };

  const { data } = result;
  const sent: ContactActionState = { status: "sent", name: data.name, email: data.email };

  // D-51: a missing or malformed elapsedMs skips the time check.
  const elapsedText = readField(formData, "elapsedMs");
  const elapsedMs = /^\d+$/.test(elapsedText) ? Number(elapsedText) : null;
  const isHoneypotFilled = readField(formData, "website").trim() !== "";
  if (isHoneypotFilled || (elapsedMs !== null && elapsedMs < dependencies.minSubmitMs)) return sent;

  if (!dependencies.rateLimiter.attempt(dependencies.clientIp)) return { status: "rate-limited", values };

  const delivered = await dependencies.deliver(formatTelegramText(data, new Date(dependencies.now())));
  return delivered ? sent : { status: "failed", values };
}
