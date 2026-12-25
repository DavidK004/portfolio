# Overview

Status: draft for review · 2026-11-28

## Purpose

A personal portfolio for David Katrinka, positioned as a **Junior Frontend Developer (React/TypeScript)**.
ESP32 / embedded, Django and Vue experience is shown as range, never as the headline (D-01).

Two audiences:

- **Recruiters** (10-second scan): who he is, what stack, where he works now, how to reach him.
- **Tech leads** (deeper look): code quality, tests, accessibility, performance, CI/CD. The portfolio
  is itself the first project, and its repo, specs and pipeline are part of the showcase.

## Goals

- Fast: Lighthouse ≥ 95 in all four categories, mobile and desktop presets, on every page.
- Accessible: WCAG 2.2 AA.
- Cheap to update: adding a project = one MDX file + images, merged to `main`, deployed automatically.
- Shows idiomatic modern React / Next.js / TypeScript.

## Non-goals (v1)

- Database, CMS or admin UI for content (D-07). Content lives in the repo behind a data layer so this can change later.
- Storing contact messages (D-06).
- Languages other than English (D-10). UI strings live in one file so Serbian can be added later.
- Light theme (design is dark only).
- Blog, comments, newsletter, auth.
- Gallery lightbox / zoom (D-33, open question).
- Collapsed-sidebar rail on screens < 1024 px (mobile uses the drawer).

## Anti-goals (would be a failure even if it "works")

- Third-party scripts, trackers, cookies or a consent banner.
- Any admin web surface (Coolify, Umami dashboard) reachable from the public internet. SSH is the one exception: public, key-only (D-34).
- Decorative JavaScript that costs Lighthouse points or blocks content without JS.
- A page that looks like an unfinished template (lorem ipsum, placeholder images, empty sections) in production.

## Stack

| Concern | Choice | Decision |
|---|---|---|
| Runtime | Node.js 24 LTS (pinned in `.nvmrc`, `engines`, Dockerfile) | D-26 |
| Framework | Next.js, latest stable at scaffold time, App Router, React 19, TypeScript `strict` | D-02 |
| Output | `output: "standalone"`, served by the standalone `server.js` (Node server) in Docker and locally | D-03, D-36 |
| Styling | Tailwind CSS v4, tokens defined in `@theme` (see design-system.md) | D-02 |
| Content | Projects: MDX via `@next/mdx`; other content: typed TS modules; all validated with Zod | D-07, D-08 |
| Forms | Server Action + shared Zod schema | D-03 |
| Contact delivery | Telegram Bot API `sendMessage` | D-04 |
| Fonts | Inter via `next/font` (self-hosted at build time) | D-32 |
| Icons | Font Awesome Free (solid + brands) as inline SVG; skill logos from Simple Icons | D-27 |
| Unit tests | Vitest; Testing Library for component render tests with fixture data (empty/many-project cases) | D-30 |
| E2E | Playwright + `@axe-core/playwright` | D-30 |
| Lint/format | ESLint (Next config, `jsx-a11y`, `id-length`, `id-denylist`), Prettier | D-30 |
| Performance gate | Lighthouse CI (`@lhci/cli`) | D-30 |
| Package manager | pnpm | D-26 |
| Analytics | Umami (self-hosted on Coolify), proxied through the site | D-11 |

## Architecture

```
                       public internet (80/443; 22 key-only SSH, D-34)
Browser ──HTTPS──▶ Coolify proxy ──▶ portfolio container (next start, standalone, non-root)
                                      ├─ prerendered pages (all routes are static)
                                      ├─ proxy.ts: unknown /projects/<slug> → prerendered 404 (D-54)
                                      ├─ Server Action "sendContactMessage" ──HTTPS──▶ api.telegram.org
                                      └─ /stats/* route handler ──Coolify network──▶ umami ──▶ umami-postgres

                       tailnet only (never public)
Laptop ──Tailscale──▶ Coolify dashboard · Umami dashboard (SSH also works over the tailnet)
GitHub Actions (ephemeral tag:ci node) ──Tailscale──▶ Coolify API (deploy)
```

### Routes

| Route | Spec | Rendering |
|---|---|---|
| `/` | home.md | static |
| `/projects` | projects.md | static |
| `/projects/[slug]` | project-detail.md | static (`generateStaticParams`; unknown slugs → 404 via `src/proxy.ts`, D-54) |
| `/about` | about.md | static |
| `/contact` | contact.md | static page + Server Action |
| not found | not-found.md | static, HTTP 404 |
| `/sitemap.xml`, `/robots.txt`, OG images | seo-analytics.md | generated |
| `/stats/*` | seo-analytics.md | route handler (proxy) |
| `/cv/david-katrinka-cv.pdf` | about.md | static file in `public/` |

### Proposed directory layout

```
content/
  projects/<slug>.mdx        one file per project
  profile.ts  skills.ts  experience.ts  education.ts
  ui-strings.ts              all UI copy (labels, headings, messages)
public/
  images/…  cv/david-katrinka-cv.pdf
src/
  app/                       routes, layouts, metadata, sitemap, robots
  components/                presentational components
  lib/content/               data layer: schemas, loaders, sort/format helpers
  lib/contact/               validation, spam checks, rate limiter, Telegram client
specs/                       these files (source of truth)
tests/e2e/                   Playwright smoke tests, one file per spec
```

### Data layer

Pages and components never import `content/*` directly; they only call `src/lib/content`
(enforced with ESLint `no-restricted-imports`, CONTENT-12). Functions: `getProfile()`, `getSkills()`,
`getSkillCategories()`, `getSkillsByIds(ids)`, `getFeaturedSkills()`, `getExperience()`, `getEducation()`, `getProjects()`,
`getFeaturedProject()`, `getNonFeaturedProjects()`, `getProjectBySlug()`, `getOtherProjects(slug, limit)`.
`getSkillsByIds(ids)` returns the skills with these ids, in the given order. An unknown id throws. Integrity validation already guarantees that project tags and experience `tech` ids exist.
Swapping to a database later means changing only this layer. Schema and behavior: content.md.

## Environment variables

| Variable | Needed at | Default / example | Purpose |
|---|---|---|---|
| `SITE_URL` | build + runtime | `https://portfolio.example` | canonical URLs, sitemap, OG |
| `ALLOW_INDEXING` | build | `false` | `true` only once the real domain is live (SEO-03) |
| `TELEGRAM_BOT_TOKEN` | runtime (secret) | — | contact delivery |
| `TELEGRAM_CHAT_ID` | runtime (secret) | — | David's private chat with the bot |
| `TELEGRAM_API_BASE_URL` | runtime | `https://api.telegram.org` | overridden to a local mock in E2E |
| `CONTACT_RATE_LIMIT_MAX` | runtime | `5` | submissions per IP per window |
| `CONTACT_RATE_LIMIT_WINDOW_SECONDS` | runtime | `3600` | |
| `CONTACT_MIN_SUBMIT_MS` | runtime | `3000` | "too fast" spam check; lowered in E2E |
| `UMAMI_WEBSITE_ID` | build | unset = analytics off | baked into the static pages' script tag |
| `UMAMI_INTERNAL_URL` | runtime | `http://umami:3000` | proxy target on the Coolify network |

`UMAMI_WEBSITE_ID`, `SITE_URL` and `ALLOW_INDEXING` must be set as **build** variables in Coolify,
because pages are prerendered.

## Deployment

### Coolify application

- Source: the GitHub repo, `main` branch, build pack **Dockerfile**.
- Multi-stage Dockerfile: `node:24-slim` base, `pnpm install --frozen-lockfile`, `pnpm build` (which runs `next build` and the CONTENT-16 launch-content check), copy
  `.next/standalone` + `.next/static` + `public` into the runtime stage, run `node server.js` as a non-root user on port 3000,
  with a `HEALTHCHECK` that calls `/` and expects 200.
- **Auto-deploy on push: off.** Deploys are triggered only by GitHub Actions (D-17).
- Domains `https://davidkatrinka.com,https://www.davidkatrinka.com`, with www redirect **Redirect to non-www**.
- Build + runtime variables: `SITE_URL=https://davidkatrinka.com`, `ALLOW_INDEXING=false`.
- Advanced → Build → **Source commit availability: Available during build**, so `SOURCE_COMMIT` reaches the build and is rendered as
  `<meta name="version">` (OPS-03).
- Dashboard **Healthcheck: disabled**, so the Dockerfile `HEALTHCHECK` applies (Coolify's check would replace it, and its HTTP check
  needs curl, which the slim image lacks; the Dockerfile check uses Node's `fetch`).

### Deploy trigger (GitHub Actions → Tailscale → Coolify API)

1. The `verify` job (below) passes on a push to `main`.
2. The `deploy` job runs `tailscale/github-action` with an OAuth client, joining as an **ephemeral** node
   tagged `tag:ci`. The Tailscale ACL lets `tag:ci` reach only `tcp:8000` (the Coolify API) on the VPS, through a `hosts` alias,
   because the VPS node is untagged.
3. It calls `POST /api/v1/deploy?uuid=<app uuid>&force=false` with `Authorization: Bearer <token>`, polls
   `GET /api/v1/deployments/{deployment_uuid}` until the deployment finishes, then requires a healthy application status (D-45).
4. Coolify builds the image from the branch head and swaps the container. Because it builds the head, not `github.sha`, the job
   first checks that `main` still points at its commit, and skips otherwise (D-45).
5. The smoke check (OPS-10) requires the public site to serve that commit over valid TLS.

GitHub **environment `production`** (deployment branches: `main` only) secrets: `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET`,
`COOLIFY_API_URL` (`http://<vps>.<tailnet>.ts.net:8000`, plain HTTP inside WireGuard), `COOLIFY_API_TOKEN` (permissions `deploy` +
`read`, scoped to the portfolio app), `COOLIFY_APP_UUID`.

### Umami

- Coolify one-click service (Umami + its own Postgres), **no public domain**.
- On the same Coolify network as the portfolio, so the portfolio reaches it at `UMAMI_INTERNAL_URL`.
- Dashboard reachable only over Tailscale: Umami's port is published on `127.0.0.1` only, and `tailscale serve` exposes it to the
  tailnet over HTTPS (`https://<vps>.<tailnet>.ts.net:<port>`). It is never published on `0.0.0.0`.

### Network and firewall

- Public: TCP 80/443 to the Coolify proxy, and TCP 22 (SSH) with **public-key login only** (D-34).
- SSH hardening: `PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitRootLogin prohibit-password` (or `no` if root
  isn't needed), and `unattended-upgrades` with security updates installed automatically (covers OpenSSH patches).
- Coolify dashboard (8000 and its realtime ports 6001/6002), Umami dashboard: tailnet only.
- Coolify manages "localhost" by SSHing from its container to the host on port 22. Any future change to port 22 must keep that path open.
- **Audit 2026-11-28** (from outside the tailnet, ports 1–10000): 22, 80 and 443 are open; 8000/6001/6002 are closed; 80/443 return
  503 (no app deployed yet); SSH answers `Permission denied (publickey)`, so it is key-only. This already satisfies OPS-04; OPS-09 is still to verify.
- **Gotcha:** Docker-published ports bypass `ufw`. Restrict them in the `DOCKER-USER` chain and/or the OVH
  network firewall, and verify from outside (OPS-04).

### Domain

- **Domain: `davidkatrinka.com`**, bought 2026-11-28 at Cloudflare (registrar + DNS).
- **Cloudflare records are DNS-only (grey cloud), not proxied (D-39).** Coolify's proxy terminates TLS with Let's Encrypt.
- DNS (2026-11-29): A records `@` and `*` → VPS, DNS-only. The `*` record covers `www`.
- Deployed straight to the domain with `ALLOW_INDEXING=false` (D-44); the `sslip.io` phase is skipped. The repo default
  `SITE_URL` stays `https://portfolio.example`; Coolify sets `SITE_URL=https://davidkatrinka.com`.
- Both hostnames are set on the Coolify application (Let's Encrypt is automatic), and `www` permanently redirects (301/308) to the apex.
- Launch: set `ALLOW_INDEXING=true`, which also turns on HSTS (D-37).
- Admin stays on Tailscale permanently. The domain gets no admin subdomains (D-18).

### Security headers (set in `next.config`)

`Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self';
base-uri 'self'; object-src 'none'` (D-29), `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
`Strict-Transport-Security: max-age=31536000; includeSubDomains` (only once served over HTTPS on the real domain).

Production builds only (`next dev` needs `'unsafe-eval'`); HSTS is sent when `ALLOW_INDEXING=true` (D-37).

## CI (GitHub Actions)

Workflow `ci.yml`, triggered on `pull_request` and on `push` to `main`. Its steps call the same `pnpm` scripts as `pnpm verify`
(`ci:prelaunch`, `ci:launch`), so local and CI order can't drift:

- **verify** (Ubuntu, Node 24, pnpm cache):
  `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm typecheck` → `pnpm test` → two production builds → E2E → Lighthouse, and a secret-leak check after each build (CONTACT-17).
  - **Build A** ("pre-launch"): `ALLOW_INDEXING=false`, no `UMAMI_WEBSITE_ID`. `pnpm test:e2e` runs the full suite against it. Both builds get dummy `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID`.
  - **Build B** ("launch"): `ALLOW_INDEXING=true`, dummy `UMAMI_WEBSITE_ID`, `SITE_URL=http://127.0.0.1:3100` (a real, reachable origin, so
    canonical URLs work and CONTENT-16's `portfolio.example` check stays meaningful). The Playwright tests tagged `@launch` (SEO-03 true branch,
    SEO-01, SEO-02, SEO-04, DETAIL-09, ANALYTICS-02), and `pnpm lhci` (which covers SEO-06), and `pnpm lhci` run against it, so the SEO audit reflects production.
    ANALYTICS-04/05 don't depend on the build, so they run in Build A with the full suite.
  - Both run with a local mock server (`tests/mock-server`) that stands in for the Telegram API and for Umami (`/script.js` returns an empty
    script, `/api/send` returns 200). This avoids console errors that would cost Best Practices points. It runs on `:3101`.
  - `verify` builds with `SOURCE_COMMIT=${{ github.sha }}`, so the OPS-03 version meta is tested.
- **deploy**: `needs: verify`, only on `push` to `main`, `concurrency: deploy` (no parallel deploys; a running deploy is never
  cancelled, a superseded pending one is), `environment: production`. Steps: tailnet join (`tag:ci`) → Coolify API reachability
  check → **main-head guard** (if `main` no longer points at this run's commit, skip deploy and smoke check; the newer run deploys,
  D-45) → `scripts/deploy/deploy.ts` (trigger, wait for finished, wait for healthy) → `scripts/deploy/smoke.ts` (OPS-10).

Lighthouse CI covers `/`, `/projects`, `/projects/portfolio`, `/about`, `/contact` and a 404 URL, each with the
mobile and desktop presets, asserting ≥ 0.95 for Performance, Accessibility, Best Practices and SEO. The 404 URL
is exempt from the SEO category, because Lighthouse fails "successful HTTP status" on a 404 by design (D-28).

Dependabot: weekly updates for npm and GitHub Actions.

## Pipeline acceptance criteria

- [x] **OPS-01** A pull request into `main` cannot be merged unless the `verify` job is green (branch protection).
- [x] **OPS-02** A push to `main` whose `verify` job fails does not start a deployment. *(Verified 2026-11-29: `tests/unit/ci-workflow.test.ts` pins `needs: verify` + push-to-main; PR runs show `deploy` skipped.)*
- [x] **OPS-03** A green `verify` on `main` triggers exactly one Coolify deployment, and the deployed container serves that commit (a build SHA is exposed, e.g. in a `<meta name="version">` tag). *(Verified 2026-11-29: merge of PR #8 (`96fffe9`) produced one API deployment in Coolify, and the site's version meta equals that commit.)*
- [ ] **OPS-04** From a host outside the tailnet, a TCP scan of the VPS shows only ports 22, 80 and 443 open, and an SSH attempt with `-o PreferredAuthentications=none` is refused with `Permission denied (publickey)` (no password or keyboard-interactive method offered).
- [ ] **OPS-05** The Coolify dashboard and Umami dashboard cannot be reached from outside the tailnet, and can be reached from inside it.
- [x] **OPS-06** The portfolio container runs as a non-root user, and its Docker healthcheck reports healthy after deploy. *(Verified 2026-11-29: image runs as `node`, uid 1000; Coolify gated the swap on the Dockerfile `HEALTHCHECK`, and the deploy job waits for `running:healthy`.)*
- [x] **OPS-07** Responses from the site include the security headers listed above (HSTS only once on HTTPS). *(Verified on the pre-launch and launch builds; re-check HSTS on `https://davidkatrinka.com` at launch.)*
- [x] **OPS-08** Lighthouse CI fails the build if any covered URL scores below 95 in any asserted category, on either preset.
- [ ] **OPS-09** On the VPS, `unattended-upgrades` is enabled for the security pocket (`/etc/apt/apt.conf.d/20auto-upgrades` has `Unattended-Upgrade "1"`), and `sshd -T` reports `passwordauthentication no` and `kbdinteractiveauthentication no`.
- [x] **OPS-10** After every deploy, the deploy job fails unless `https://davidkatrinka.com/` returns 200 over a certificate valid for the name, its `<meta name="version">` equals the deployed commit, `https://www.davidkatrinka.com/` redirects permanently (301/308) to `https://davidkatrinka.com/`, and `http://davidkatrinka.com/` redirects to HTTPS. *(Verified 2026-11-29 on the first automated deploy, `96fffe9`: 200, Let's Encrypt cert, version meta, 301 for `www` and `http`.)*

## Foundation acceptance criteria (step 0)

- [x] **FOUND-01** (unit) The ESLint config reports `id-length` for a single-letter identifier other than `_`, `x`, `y`; reports `id-denylist` for each of `res, req, err, btn, idx, el, cb, ctx`; allows `x`, `y`, `_`; and reports `jsx-a11y/alt-text` for an `<img>` without `alt`.
- [x] **FOUND-02** (e2e) On the production build, `/` loads with no console errors, no request to any origin other than the site's, and no axe violations at 1440 × 900 and 390 × 844.
- [x] **FOUND-03** (ci) The `verify` job runs on every pull request and on pushes to `main`, executes lint → typecheck → unit → Build A + E2E → Build B + `@launch` E2E + Lighthouse, and fails when any step fails.

## Recommended spec order

content.md → shell.md → OPS deployment walking skeleton (OPS-02, -03, -06, -10, plus SEO-03; D-44) → home.md → projects.md → project-detail.md →
about.md → contact.md → not-found.md → seo-analytics.md → remaining OPS criteria above. Work one spec at a time (see CLAUDE.md).

## Spec index

| File | ID prefix |
|---|---|
| design-system.md | (tokens, components) |
| decisions.md | D-xx |
| content.md | CONTENT |
| shell.md | SHELL |
| home.md | HOME |
| projects.md | PROJ |
| project-detail.md | DETAIL |
| about.md | ABOUT |
| contact.md | CONTACT |
| not-found.md | NF |
| seo-analytics.md | SEO, ANALYTICS |
| overview.md (this file) | OPS |
