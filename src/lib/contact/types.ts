export type ContactField = "name" | "email" | "message";
export type ContactValues = Record<ContactField, string>;
export type ContactFieldErrors = Partial<Record<ContactField, string>>;

export type ContactActionState =
  | { status: "idle" }
  | { status: "invalid"; fieldErrors: ContactFieldErrors; values: ContactValues }
  | { status: "sent"; name: string; email: string }
  | { status: "rate-limited"; values: ContactValues }
  | { status: "failed"; values: ContactValues };

export const IDLE_STATE: ContactActionState = { status: "idle" };
export const CONTACT_FIELDS: readonly ContactField[] = ["name", "email", "message"];
export const MESSAGE_MAX_LENGTH = 2000;
