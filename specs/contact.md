# Contact (`/contact`)

Design: `design/Contact.png`. Decisions: D-04, D-05, D-06, D-20, D-21, D-51, D-52.

## Layout

```
                  Contact me (h1)
   Enter your details and the message you wish to send   ← subtitle
                ┌ Name ─────────────────┐     ← visible label above (D-21)
                │ Jane Doe              │     340 × 56 pill, field bg, line-strong border
                └───────────────────────┘
                ┌ Email ────────────────┐
                │ jane@company.com      │
                └───────────────────────┘
                ┌ Message ──────────────┐
                │                       │     textarea, min 112 px, radius 20
                └───────────────────────┘
                      0 / 2000              ← character counter (polite, see below)
                [✈ Send Message]            ← primary, centered
             (status / error region)
                       footer
```

At < 640 the fields are full width (max 340 px from 640 up, as designed).

Sizes (ESTIMATED from `Contact.png`, labels added per D-21):

- Header → form `gap-10`. Column `mx-auto flex w-full flex-col sm:max-w-85` (340 px from 640) on a wrapper `div` that holds the form
  (or the success panel) plus the status and alert live regions (`not-empty:mt-6`, so empty regions add no gap). The form itself is
  `flex flex-col gap-6`. Field group `flex flex-col gap-2`.
- Label `text-[0.875rem]/5 font-semibold text-fg`.
- Input `h-14 w-full rounded-full border border-line-strong bg-field px-6 text-[1rem]/6 text-fg placeholder:text-muted`; invalid `border-danger`.
  Textarea: same, but `min-h-28 rounded-[20px] py-4 resize-y`.
- Counter `text-center text-[0.875rem]/5 text-muted`.
- Error `flex items-start gap-2 text-[0.875rem]/5 text-danger` with a decorative `faCircleExclamation` (`size-4 mt-0.5 shrink-0`).
- Button `buttonClassName("primary", "self-center")` with `faPaperPlane`, plus `aria-disabled:cursor-not-allowed aria-disabled:opacity-60`.
- Alert box `rounded-2xl border border-danger bg-surface p-4 text-[1rem]/6 text-fg`; link `text-fg underline hover:text-primary`.
- Success panel `rounded-2xl bg-surface p-8 text-center` with `h2` `text-xl/7 font-bold text-fg` and text `text-[1rem]/6 text-muted`.
- IDs: fields `contact-name`, `contact-email`, `contact-message`; errors `<field-id>-error`; counter `contact-message-counter`; success heading `contact-sent-heading`.

## Behavior

- When this page lands, add it to `SHELL_PAGES` (`tests/e2e/support/pages.ts`) and `lighthouse/urls.cjs`, and set `prefetch: true` on its nav item in `src/lib/shell/navigation.ts` (D-41).

### Form

- `<form action>` from `useActionState(sendContactMessage)` for the no-JS path; with JS, `onSubmit` validates and calls the action (D-52). `noValidate` with JS present (custom messages), native `required` without JS.
- Fields:
  - Name: `autocomplete="name"`.
  - Email: `type="email" autocomplete="email"`.
  - Message: textarea with a character counter. Its text is updated visually (`counter`: "{count} / {max}"). Near the limit it is announced through a separate polite live region, at most once per second, from 1900 characters: `counterRemaining` "{count} characters left", or `counterOver` "{count} characters over the limit".
- Hidden honeypot: `website` input inside a visually hidden, `aria-hidden` wrapper with `tabindex="-1"` and `autocomplete="off"`.
- Time on form: `elapsedMs`, measured on the client from mount to submit (D-51); no hidden input.

### Validation (shared Zod schema, client and server)

| Field | Rule (after trim) | Error message |
|---|---|---|
| name | 2–100 chars | "Please enter your name (2–100 characters)." |
| email | valid email, ≤ 254 chars | "Please enter a valid email address." |
| message | 10–2000 chars | "Please write a message of 10–2000 characters." |

- **Client:** validate on submit, then re-validate each field on blur once it has been shown an error. Errors go below the field (`danger` + icon),
  linked with `aria-describedby`, with `aria-invalid="true"`. Focus moves to the first invalid field.
- **Server:** always re-validates. It returns `{ status: "invalid", fieldErrors }` without contacting Telegram.

### Server Action order (`src/lib/contact`)

1. Parse and validate → `invalid`.
2. Honeypot non-empty **or** `elapsedMs < CONTACT_MIN_SUBMIT_MS` (missing `elapsedMs` → that check is skipped) → return `{ status: "sent" }` **without** sending (silent drop).
3. Rate limit per client IP, taken from the **rightmost** `X-Forwarded-For` entry, which is the one appended by the Coolify proxy.
   Earlier entries are client-controlled and spoofable. More than `CONTACT_RATE_LIMIT_MAX` in a sliding
   `CONTACT_RATE_LIMIT_WINDOW_SECONDS` window → `{ status: "rate-limited" }`.
4. `POST {TELEGRAM_API_BASE_URL}/bot{TOKEN}/sendMessage` with `chat_id`, plain `text`, `disable_web_page_preview: true`, and a 10 s timeout.
   A non-2xx response, a timeout or a network error → `{ status: "failed" }`. The error is logged server-side (without message content); the token is never logged.
5. Success → `{ status: "sent" }`.

Telegram text format:

```
📬 New portfolio message
Name: <name>
Email: <email>
Sent: <ISO 8601 UTC>

<message>
```

### UI states

| State | UI |
|---|---|
| idle | as designed |
| submitting | button `aria-disabled` (D-52), label "Sending…", `aria-busy` on the form; status region (`role="status"`) says "Sending your message…" |
| sent | form replaced by a success panel: heading "Message sent", text "Thanks, <name>. I'll reply to <email> soon."; focus moves to the heading |
| invalid | field errors as above |
| rate-limited | `role="alert"` "You've sent several messages already. Please try again later or email me at <email link>." Inputs kept |
| failed | `role="alert"` "Your message couldn't be sent. Please try again, or email me directly at <email link>." Inputs kept |

Without JS, the server action re-renders the page with the same states (progressive enhancement).

## Content needed

Profile email (for the fallback link). Telegram bot: create it with @BotFather, send it `/start` from your account, read your chat ID,
and store `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` in Coolify (runtime secrets).

**Coolify:** add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as runtime-only variables (Build variable **off**) before the merge deploys.

## Testing notes

E2E runs against a local mock Telegram server (`TELEGRAM_API_BASE_URL`) that records requests and can be switched to fail, with
`CONTACT_MIN_SUBMIT_MS=0` and `CONTACT_RATE_LIMIT_MAX=1000` (all E2E submissions share 127.0.0.1). CONTACT-10 and CONTACT-11 are unit tests: the handler takes the minimum time as input and the rate limiter takes an injectable clock.

## Acceptance criteria

- [ ] **CONTACT-01** (e2e) The page has `h1` "Contact me" followed by the subtitle.
- [ ] **CONTACT-02** (e2e) Name, Email and Message each have a visible `<label>` programmatically associated with the field (accessible names "Name", "Email", "Message"); Name has `autocomplete="name"`, Email has `type="email"` and `autocomplete="email"`.
- [ ] **CONTACT-03** (unit) The schema accepts boundary values (name 2 and 100 chars, message 10 and 2000 chars after trim) and rejects 1/101 and 9/2001, invalid emails (`a@`, `a b@c.d`) and emails over 254 chars, with the messages in the table.
- [ ] **CONTACT-04** (e2e) Submitting the empty form makes no network request to the action, shows 3 error messages, sets `aria-invalid="true"` on all three fields with `aria-describedby` pointing to their messages, and focuses Name.
- [ ] **CONTACT-05** (unit) The action called with invalid data returns `status: "invalid"` with field errors, and the Telegram client isn't called.
- [ ] **CONTACT-06** (e2e) During submission (mock delays 1 s) the button is `aria-disabled` and reads "Sending…", and the status region contains "Sending your message…".
- [ ] **CONTACT-07** (e2e) A valid submission makes the mock receive exactly one `sendMessage` with the configured `chat_id`, no `parse_mode`, and text containing the name, email and message; the success heading "Message sent" appears and has focus.
- [ ] **CONTACT-08** (e2e) When the mock returns 500 (and separately when it doesn't respond within 10 s), an alert with "couldn't be sent" and a `mailto:` link to the profile email appears, and the typed values remain in the fields.
- [ ] **CONTACT-09** (unit + e2e) With the honeypot filled, the action returns `status: "sent"` and the Telegram client/mock receives nothing.
- [ ] **CONTACT-10** (unit) A submission whose `elapsedMs` is below `CONTACT_MIN_SUBMIT_MS` returns `status: "sent"` without calling Telegram; one at or above it is sent; one without `elapsedMs` is sent (D-51).
- [ ] **CONTACT-11** (unit) With max 5 per 3600 s, the 6th valid submission from the same IP within the window returns `status: "rate-limited"` without calling Telegram; after the window slides past the oldest attempt (injected clock), a submission is accepted; a different IP isn't affected.
- [ ] **CONTACT-12** (unit) The Telegram text follows the format above, uses UTC ISO 8601, is at most 4096 characters for a 2000-character message with 100-character name and 254-character email, and passes user input through verbatim (no HTML/Markdown escaping needed, since there is no `parse_mode`).
- [ ] **CONTACT-13** (e2e) With JavaScript disabled, a valid submission still reaches the mock, and the server-rendered page shows the "Message sent" state.
- [ ] **CONTACT-14** (e2e) The computed border color of each input is `#6B6B8A` (contrast ≥ 3:1 against the page and field backgrounds).
- [ ] **CONTACT-15** (e2e) axe reports no A/AA violations at 1440 × 900 and 390 × 844, in the idle state, the invalid state and the failed state.
- [ ] **CONTACT-16** (e2e) The honeypot field isn't reachable by Tab and isn't exposed in the accessibility tree.
- [ ] **CONTACT-17** (ci) After `pnpm build:prelaunch` and `pnpm build:launch` (dummy secret values), no file under `.next/static` and no prerendered page file under `.next/server/app` (`.html`, `.rsc`, `.meta`, `.body`, `.segments/**`) contains the value of `TELEGRAM_BOT_TOKEN` or `TELEGRAM_CHAT_ID`.
- [ ] **CONTACT-18** (ci) Lighthouse ≥ 95 in all four categories, mobile and desktop.
