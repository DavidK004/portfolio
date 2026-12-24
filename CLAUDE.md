# CLAUDE.md

Personal portfolio: Next.js (App Router) + TypeScript + Tailwind v4, Node 24, pnpm. Deployed to Coolify on a VPS.
Start with `specs/overview.md`.

## Specs are the source of truth

- `specs/` defines what gets built. `design/` (Figma PNGs + `tokens.md`) is the visual reference. Where they differ, `specs/design-system.md` wins.
- If implementation must deviate from a spec, **update the spec and `specs/decisions.md` first**, then the code.
- Work on **one spec at a time**, in the order listed in `specs/overview.md`. When it's done, tick its acceptance checkboxes (`- [x] HOME-04 …`).
- Never invent content. Missing copy or images go in the spec's "Content needed" table, not in lorem ipsum.

## Definition of done (per spec)

All acceptance criteria are met and ticked · `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e` pass · Lighthouse CI passes
(≥ 95 in all four categories, mobile and desktop, every page).

## Commands

Script names are decided; they are created during scaffolding.

| Command | Does |
|---|---|
| `pnpm dev` | dev server on :3000 |
| `pnpm build` / `pnpm start` | production build / serve it |
| `pnpm lint` | ESLint (incl. jsx-a11y, id-length, id-denylist) + Prettier check |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest (unit + component render tests) |
| `pnpm test:e2e` | Playwright smoke + axe tests against a production build, with the mock server |
| `pnpm lhci` | Lighthouse CI (mobile + desktop, all pages) |
| `pnpm verify` | all of the above, in CI order |
| `pnpm build:prelaunch` / `pnpm build:launch` | Build A (`ALLOW_INDEXING=false`, no Umami) / Build B (indexing on, dummy Umami id, `SITE_URL=http://127.0.0.1:3100`) |
| `pnpm ci:prelaunch` | Build A + E2E without `@launch` tests |
| `pnpm ci:launch` | Build B + `@launch` E2E + Lighthouse |

`pnpm test:e2e` and `pnpm lhci` need a prior build; they serve it on :3100 via `pnpm start` (standalone `server.js`, D-36).

Run one criterion: `pnpm test:e2e --grep HOME-04` or `pnpm test -t CONTACT-11`.

## Naming

- Descriptive names. No single-letter or abbreviated identifiers: not `l`, `r`, `e`, `res`, `req`, `err`, `btn`, `idx`, `el`, `cb`, `ctx`.
  Use `event` in handlers, `response`, `request`, `error`, `index`.
- Enforced with ESLint `id-length: ["error", { min: 2, exceptions: ["_", "x", "y"] }]` plus `id-denylist` for the abbreviations above.
  Don't add exceptions without a reason in `decisions.md`.

## Testing

- **TDD only for real logic:** validation schemas, data-layer helpers, formatters, rate limiter, spam checks, Telegram client, analytics proxy.
  Write the failing Vitest test first.
- **No test-first for purely presentational components.** Render tests with fixture data only where a spec asks for them (empty/many states).
- **Playwright smoke tests per page** in `tests/e2e/<spec>.spec.ts`. Every test title starts with its criterion ID: `test("HOME-04: latest project card …")`.
  Unit tests that verify a criterion use the same prefix.
- Every page's smoke test runs `@axe-core/playwright` with the tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa` at desktop and mobile sizes.
- The E2E suite never calls the real Telegram or Umami. Use the mock server via `TELEGRAM_API_BASE_URL` / `UMAMI_INTERNAL_URL`.

## Accessibility (WCAG 2.2 AA)

- Semantic HTML first: landmarks, one `h1`, real `<button>` / `<a>`, labels on every field. ARIA only where no native element fits.
- Everything works with the keyboard. Visible focus everywhere (2 px Primary outline, `:focus-visible`). Never remove an outline without a replacement.
- Respect `prefers-reduced-motion` (no movement) and keep content visible without JS.
- Use the color tokens from `specs/design-system.md` only. Border `line` is decorative; inputs use `line-strong`; `muted` text never goes on `chip`.
- `eslint-plugin-jsx-a11y` (recommended, strict where possible) must pass.

## Architecture rules

- Pages read content only through `src/lib/content` (lint-enforced). No direct imports from `content/`.
- All routes are statically rendered. The only server code at runtime is the contact Server Action, the `/stats` proxy, and `src/proxy.ts`, which sends unknown project slugs to the 404 page (D-54).
- No third-party scripts, cookies or external requests from the browser. Fonts and icons are self-hosted / inline.
- UI copy lives in `content/ui-strings.ts`, not hard-coded in components.
- Secrets (`TELEGRAM_*`) are server-only. Never import them into client components or `NEXT_PUBLIC_*`.
- Admin web surfaces (Coolify, Umami dashboard) are Tailscale-only. Never add a public route to them. SSH is public but key-only (D-34).

## Git and CI

- Branch from `main`; open a PR; `main` is protected and requires the `verify` job.
- Merging to `main` deploys automatically (GitHub Actions → Tailscale → Coolify API). Don't enable Coolify auto-deploy.
