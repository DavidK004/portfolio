"use client";

import {
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from "react";
import { faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import { buttonClassName } from "@/components/button-link";
import { Icon } from "@/components/icon";
import { contactSubmitResult, trackEvent } from "@/lib/analytics/track";
import { uiStrings } from "@/lib/content/shared";
import { counterAnnouncement } from "@/lib/contact/counter";
import { validateContact, validateContactField } from "@/lib/contact/schema";
import { sendContactMessage } from "@/lib/contact/send-contact-message";
import {
  CONTACT_FIELDS,
  IDLE_STATE,
  MESSAGE_MAX_LENGTH,
  type ContactActionState,
  type ContactField,
  type ContactFieldErrors,
  type ContactValues,
} from "@/lib/contact/types";
import { formatTemplate } from "@/lib/text/template";
import { ContactAlert } from "./contact-alert";
import { FormField } from "./form-field";

const strings = uiStrings.contact;

const EMPTY_VALUES: ContactValues = { name: "", email: "", message: "" };
const COUNTER_ID = "contact-message-counter";
const SENT_HEADING_ID = "contact-sent-heading";
const ANNOUNCE_INTERVAL_MS = 1000;

function fieldId(field: ContactField): string {
  return `contact-${field}`;
}

function subscribeToNothing(): () => void {
  return () => {};
}

// False on the server and during hydration, true once hydrated: the form is enhanced only when JS runs.
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

function isContactField(name: string): name is ContactField {
  return (CONTACT_FIELDS as readonly string[]).includes(name);
}

/**
 * The contact form (contact.md, D-52). Without JS, `<form action>` posts to the Server Action and the server renders the
 * result. With JS, `onSubmit` validates on the client and calls the action itself, keeping the controlled values.
 */
export function ContactForm({ email }: { email: string }) {
  const [serverState, formAction] = useActionState(sendContactMessage, IDLE_STATE);
  const [clientState, setClientState] = useState<ContactActionState | null>(null);
  const [isPending, startTransition] = useTransition();
  const state = clientState ?? serverState;

  const [values, setValues] = useState<ContactValues>(() => ("values" in state ? state.values : EMPTY_VALUES));
  const [errors, setErrors] = useState<ContactFieldErrors>(() =>
    serverState.status === "invalid" ? serverState.fieldErrors : {},
  );
  // Fields that have shown an error are re-validated on blur (contact.md → Validation).
  const [errorShownFields, setErrorShownFields] = useState<ReadonlySet<ContactField>>(
    () => new Set(CONTACT_FIELDS.filter((field) => errors[field] !== undefined)),
  );
  // With JS, custom validation messages replace the native ones; without it, `required` and `type="email"` apply.
  const enhanced = useHydrated();
  const [announcement, setAnnouncement] = useState("");

  const mountedAtRef = useRef<number | null>(null);
  const focusFieldRef = useRef<ContactField | null>(null);
  const pendingAnnouncementRef = useRef("");
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);
  const handledStatusRef = useRef<ContactActionState["status"] | null>(null);

  // Next hides pages in <Activity> (cacheComponents) instead of unmounting them: hiding runs this cleanup but keeps
  // state and refs, and showing the page runs the effect again. So only the first mount starts the clock (D-51),
  // and the cleanup resets the timer ref, or later announcements would never be scheduled.
  useEffect(() => {
    mountedAtRef.current ??= performance.now();
    return () => {
      if (announceTimerRef.current !== null) clearTimeout(announceTimerRef.current);
      announceTimerRef.current = null;
    };
  }, []);

  // Focus the first invalid field once its error has rendered, so the description is read with it.
  useLayoutEffect(() => {
    const field = focusFieldRef.current;
    if (field === null) return;
    focusFieldRef.current = null;
    document.getElementById(fieldId(field))?.focus();
  }, [errors]);

  // Focus the heading only when the status changes to "sent", not each time a hidden page is shown again.
  useEffect(() => {
    if (state.status === handledStatusRef.current) return;
    handledStatusRef.current = state.status;
    if (state.status === "sent") sentHeadingRef.current?.focus();
  }, [state.status]);

  function showErrors(fieldErrors: ContactFieldErrors): void {
    focusFieldRef.current = CONTACT_FIELDS.find((field) => fieldErrors[field] !== undefined) ?? null;
    setErrors({ ...fieldErrors });
    setErrorShownFields((previous) => {
      const next = new Set(previous);
      for (const field of CONTACT_FIELDS) if (fieldErrors[field] !== undefined) next.add(field);
      return next;
    });
  }

  // Polite counter announcements, at most one per second, with the latest text (trailing).
  function scheduleAnnouncement(length: number): void {
    pendingAnnouncementRef.current = counterAnnouncement(length) ?? "";
    if (announceTimerRef.current !== null) return;
    announceTimerRef.current = setTimeout(() => {
      announceTimerRef.current = null;
      setAnnouncement(pendingAnnouncementRef.current);
    }, ANNOUNCE_INTERVAL_MS);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void {
    const { name, value } = event.currentTarget;
    if (!isContactField(name)) return;
    setValues((previous) => ({ ...previous, [name]: value }));
    if (name === "message") scheduleAnnouncement(value.length);
  }

  function handleBlur(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>): void {
    const { name, value } = event.currentTarget;
    if (!isContactField(name) || !errorShownFields.has(name)) return;
    const error = validateContactField(name, value);
    setErrors((previous) => ({ ...previous, [name]: error }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    // D-52: the button is only aria-disabled while sending, so a second submit is ignored here.
    if (isPending) return;
    // A new attempt clears the outcome of the previous one, so a stale failed/rate-limited alert doesn't stay up when
    // client validation stops this submit.
    setClientState(IDLE_STATE);
    const result = validateContact(values);
    if (!result.success) {
      showErrors(result.fieldErrors);
      return;
    }
    setErrors({});
    const formData = new FormData(event.currentTarget);
    if (mountedAtRef.current !== null) {
      formData.set("elapsedMs", String(Math.round(performance.now() - mountedAtRef.current)));
    }
    const submittedValues = values;
    startTransition(async () => {
      let nextState: ContactActionState;
      try {
        // The action ignores the previous state, so don't post the earlier values back.
        nextState = await sendContactMessage(IDLE_STATE, formData);
      } catch {
        // D-52: a transport error becomes "failed", not an error boundary.
        nextState = { status: "failed", values: submittedValues };
      }
      // Once per resolved action; client-side validation failures never reach here. Only the status is sent.
      const submitResult = contactSubmitResult(nextState);
      if (submitResult) trackEvent("contact-submit", { result: submitResult });
      startTransition(() => {
        setClientState(nextState);
        if (nextState.status === "invalid") showErrors(nextState.fieldErrors);
      });
    });
  }

  const alertTemplate = isPending
    ? null
    : state.status === "rate-limited"
      ? strings.rateLimited
      : state.status === "failed"
        ? strings.failed
        : null;

  return (
    <div className="mx-auto flex w-full flex-col sm:max-w-85">
      {state.status === "sent" ? (
        <section aria-labelledby={SENT_HEADING_ID} className="rounded-2xl bg-surface p-8 text-center">
          <h2 id={SENT_HEADING_ID} ref={sentHeadingRef} tabIndex={-1} className="text-xl/7 font-bold text-fg">
            {strings.sentHeading}
          </h2>
          <p className="mt-2 text-[1rem]/6 text-muted">
            {formatTemplate(strings.sentText, { name: state.name, email: state.email })}
          </p>
        </section>
      ) : (
        <form
          action={formAction}
          onSubmit={handleSubmit}
          noValidate={enhanced}
          aria-busy={isPending || undefined}
          className="flex flex-col gap-6"
        >
          <FormField
            id={fieldId("name")}
            name="name"
            label={strings.nameLabel}
            error={errors.name}
            invalid={errors.name !== undefined}
            value={values.name}
            onChange={handleChange}
            onBlur={handleBlur}
            required
            autoComplete="name"
            placeholder={strings.namePlaceholder}
          />
          <FormField
            id={fieldId("email")}
            name="email"
            label={strings.emailLabel}
            error={errors.email}
            invalid={errors.email !== undefined}
            type="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            required
            autoComplete="email"
            placeholder={strings.emailPlaceholder}
          />
          <div className="flex flex-col gap-2">
            <FormField
              id={fieldId("message")}
              name="message"
              label={strings.messageLabel}
              error={errors.message}
              describedBy={COUNTER_ID}
              invalid={errors.message !== undefined}
              multiline
              value={values.message}
              onChange={handleChange}
              onBlur={handleBlur}
              required
            />
            <p id={COUNTER_ID} className="text-center text-[0.875rem]/5 text-muted">
              {formatTemplate(strings.counter, { count: values.message.length, max: MESSAGE_MAX_LENGTH })}
            </p>
            <p aria-live="polite" className="sr-only">
              {announcement}
            </p>
          </div>
          {/* Honeypot (contact.md): hidden from sight, the accessibility tree and the tab order. */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor="contact-website">{strings.honeypotLabel}</label>
            <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <button
            type="submit"
            aria-disabled={isPending || undefined}
            className={buttonClassName(
              "primary",
              "self-center aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
            )}
          >
            <Icon icon={faPaperPlane} className="size-4 shrink-0" />
            {isPending ? strings.sending : strings.send}
          </button>
        </form>
      )}
      <p role="status" className="text-center text-[0.875rem]/5 text-muted not-empty:mt-6">
        {isPending ? strings.sendingStatus : null}
      </p>
      <div role="alert" className="not-empty:mt-6">
        {alertTemplate === null ? null : <ContactAlert template={alertTemplate} email={email} />}
      </div>
    </div>
  );
}
