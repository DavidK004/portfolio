import { z } from "zod";
import { uiStrings } from "@/lib/content/shared";
import { MESSAGE_MAX_LENGTH, type ContactField, type ContactFieldErrors, type ContactValues } from "./types";

// D-29: the CSP has no 'unsafe-eval'. Without jitless, building the first z.object() probes `new Function("")`, which the
// browser reports as a CSP violation even though Zod catches the error. Must run before any schema below is built.
z.config({ jitless: true });

const { errors } = uiStrings.contact;

// Multipart posts (the action's fetch and the no-JS form) turn each line break into "\r\n", while the textarea and the
// client counter count "\n". Normalising first makes client and server count the same length.
function normaliseLineBreaks(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

function normalisedString() {
  return z.string().overwrite(normaliseLineBreaks).trim();
}

export const contactSchema = z.object({
  name: normalisedString().min(2, errors.name).max(100, errors.name),
  email: normalisedString().max(254, errors.email).pipe(z.email(errors.email)),
  message: normalisedString().min(10, errors.message).max(MESSAGE_MAX_LENGTH, errors.message),
});

export function validateContact(
  input: ContactValues,
): { success: true; data: ContactValues } | { success: false; fieldErrors: ContactFieldErrors } {
  const result = contactSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const fieldErrors: ContactFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as ContactField | undefined;
    if (field !== undefined && fieldErrors[field] === undefined) {
      fieldErrors[field] = issue.message;
    }
  }
  return { success: false, fieldErrors };
}

export function validateContactField(field: ContactField, value: string): string | undefined {
  const result = contactSchema.shape[field].safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}
