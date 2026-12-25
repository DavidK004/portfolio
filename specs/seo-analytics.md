# SEO and analytics

Cross-cutting. Decisions: D-11, D-12, D-13, D-28, D-55, D-56, D-57, D-58.

## SEO behavior

- **Metadata API:** every route exports a title (shell.md pattern), a description (≤ 160 chars), and `alternates.canonical` = `SITE_URL` + path (no trailing slash).
  `metadataBase` = `SITE_URL`.
- **`/sitemap.xml`** (`app/sitemap.ts`): `/`, `/projects`, `/about`, `/contact` and every `/projects/<slug>`, with `lastModified` from the build date
  (projects: `finishedOn ?? startedOn`). `lastModified` = the build date, inlined as `BUILD_DATE` by `next.config.ts` (D-56).
- **`/robots.txt`** (`app/robots.ts`): with `ALLOW_INDEXING=true` → `Allow: /` + `Sitemap: <SITE_URL>/sitemap.xml`; otherwise → `Disallow: /`.
  With indexing off, every page also gets `<meta name="robots" content="noindex, nofollow">`. Built early, with the deploy walking
  skeleton (D-44): `src/lib/indexing.ts`, `app/robots.ts`, root layout metadata.
- **Open Graph / Twitter:** `og:title`, `og:description`, `og:url`, `og:type` (`website`; `article` on projects), `og:image` 1200 × 630 PNG
  generated with `next/og` (dark `base` background, title in `fg`, accent in `primary`, "David Katrinka · Junior Frontend Developer"),
  and `twitter:card=summary_large_image`. One image for each static page and one per project.
- **JSON-LD:**
  - `Person` on `/` and `/about`: name, jobTitle, url, image, sameAs = socials, email.
  - `CreativeWork` on project pages: name, description, dateCreated, author → Person, url, codeRepository if a repo link exists.
- **Favicon set:** `icon.svg` (the "DK" monogram drawn as paths, Primary on Base) + `apple-icon` (180 × 180 PNG generated from the same paths with `next/og`) + `manifest.webmanifest` (theme color `#171725`). `favicon.ico` is removed (D-57).

## Analytics behavior (Umami)

- Enabled only when `UMAMI_WEBSITE_ID` is set at build time; otherwise no script and no requests.
- Script tag: `<script defer src="/stats/script.js" data-website-id="…" data-host-url="/stats" data-do-not-track="true">`.
  `data-do-not-track` makes Umami respect the browser's DNT setting.
- **Proxy:** route handler `app/stats/[...path]/route.ts`:
  - Forwards **only** `GET /stats/script.js` and `POST /stats/api/send` to `UMAMI_INTERNAL_URL`; everything else → 404.
  - Passes the `User-Agent` and the client IP (`X-Forwarded-For`), so visitor counts and locations work. The client IP is the rightmost
    `X-Forwarded-For` entry, the same helper as the contact rate limiter.
  - Upstream timeout 5 s; `send` bodies over 16 KiB → 413; the script is cached in memory for 24 h and sent with `Cache-Control: public, max-age=86400`; every HTTP method reaches the handler, so anything not forwarded is 404 (D-58).
  - Upstream failures return 204 for `send` (never break the page) and 503 for the script. A failure is a thrown fetch, a timeout or an upstream
    status ≥ 500 (D-58); any other upstream status is passed through.
- **Events** (names are kebab-case; `data-umami-event` attributes unless noted):

| Event | Where | Data |
|---|---|---|
| `cv-open` | About → View CV | — |
| `project-live` | Detail → View Project (live link) | `slug` |
| `project-code` | Detail → View Code | `slug` |
| `social-click` | footer and About social links | `network` (github, linkedin, telegram, email) |
| `contact-submit` | Contact, after the action resolves (`window.umami?.track`) | `result` (sent, invalid, rate-limited, failed) |

No personal data in event data. Never send name, email or message.

Project cards link to the detail page, and Umami's pageview already counts that, so `project-live` is only on the detail page's live link (D-55).

## Content needed

| Item | Draft | Status |
|---|---|---|
| Meta description `/` | the profile tagline | **[check]** |
| Meta description `/projects` | "Projects by David Katrinka, junior frontend developer: React and TypeScript apps, with the code and the story behind each one." | **[check]** |
| Meta description `/about` | "About David Katrinka: a junior frontend developer at HTEC working in React and TypeScript. Skills, experience, education and CV." | **[check]** |
| Meta description `/contact` | "Get in touch with David Katrinka about a frontend role or a project. Send a message here, and he will reply by email." | **[check]** |
| Meta description `/projects/<slug>` | the project's `summary` | **[check]** |
| OG image wording | drafted in the OG task (title, accent, byline) | **[check]** |
| "DK" monogram | interim paths drawn in code (D-57); David to replace with the final design | **[check]** |

## Acceptance criteria

- [x] **SEO-01** (e2e) Every indexable page has a unique `<title>`, a `meta[name=description]` of 50–160 characters, and a canonical link equal to `SITE_URL` + its path.
- [x] **SEO-02** (e2e) `/sitemap.xml` returns 200 XML listing exactly `/`, `/projects`, `/about`, `/contact` and `/projects/portfolio` (absolute URLs on `SITE_URL`), and no 404 URL.
- [x] **SEO-03** (e2e, two builds) With `ALLOW_INDEXING=false`, `/robots.txt` contains `Disallow: /` and every page has a robots `noindex` meta tag; with `ALLOW_INDEXING=true`, robots.txt allows `/`, references the sitemap, and no page except the 404 has `noindex`.
- [x] **SEO-04** (e2e) Every indexable page has `og:title`, `og:description`, `og:url`, `og:image` and `twitter:card`; each `og:image` URL returns 200 `image/png` at 1200 × 630.
- [x] **SEO-05** (e2e) `/` and `/about` contain one valid JSON-LD `Person` with `name` "David Katrinka" and `jobTitle` "Junior Frontend Developer"; `/projects/portfolio` contains a `CreativeWork` whose `name` is the project title.
- [x] **SEO-06** (ci) Lighthouse SEO ≥ 95 on every indexable page (mobile and desktop) with `ALLOW_INDEXING=true`. *(Verified 2026-12-25: Lighthouse SEO median 1.00 on every indexable URL (/, /projects, /about, /contact, /projects/portfolio), 5 runs each; desktop reports inspected, mobile preset passed the same ≥ 0.95 assertion in `pnpm verify`; Build B.)*
- [x] **SEO-07** (e2e) Every indexable page links `icon.svg` (`image/svg+xml`), an `apple-touch-icon` that returns a 180 × 180 PNG, and a manifest whose `theme_color` is `#171725`; each returns 200.
- [x] **ANALYTICS-01** (e2e) Built without `UMAMI_WEBSITE_ID`: no `script[src="/stats/script.js"]` on any page, and no requests to `/stats/*` during navigation.
- [x] **ANALYTICS-02** (e2e) Built with `UMAMI_WEBSITE_ID`: exactly one deferred script from `/stats/script.js`; during a full navigation of all pages, no request goes to any origin other than the site's; `document.cookie` is empty, and no response sets a cookie.
- [x] **ANALYTICS-03** (unit) The proxy forwards only `GET script.js` and `POST api/send`, returns 404 for any other path, passes `User-Agent` and `X-Forwarded-For`, returns 204 for `send` when upstream fails, and 503 for the script when upstream fails.
- [x] **ANALYTICS-04** (e2e) The elements listed in the events table carry the right `data-umami-event` and `data-umami-event-*` attributes (e.g. the footer GitHub link has `data-umami-event="social-click"` and `data-umami-event-network="github"`).
- [x] **ANALYTICS-05** (e2e) After a successful contact submission with a stubbed `window.umami.track`, it was called once with `("contact-submit", { result: "sent" })`, and no argument contains the submitted name, email or message.
