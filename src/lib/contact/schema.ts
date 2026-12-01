import { z } from "zod";
import { uiStrings } from "@/lib/content/shared";
import type { ContactField, ContactFieldErrors, ContactValues } from "./types";

// D-29: the CSP has no 'unsafe-eval'. Without jitless, building the first z.object() probes `new Function("")`, which the
// browser reports as a CSP violation even though Zod catches the error. Must run before any schema below is built.
z.config({ jitless: true });

const { errors } = uiStrings.contact;

export const contactSchema = z.object({
  name: z.string().trim().min(2, errors.name).max(100, errors.name),
  email: z.string().trim().max(254, errors.email).pipe(z.email(errors.email)),
  message: z.string().trim().min(10, errors.message).max(2000, errors.message),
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
