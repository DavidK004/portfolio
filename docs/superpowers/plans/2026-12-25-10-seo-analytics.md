# SEO and Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Meet SEO-01, -02, -04 … -07 and ANALYTICS-01 … -05: per-page metadata, sitemap, OG images, JSON-LD, the favicon set, and cookieless Umami through a first-party `/stats` proxy.

**Architecture:** The logic lives in small, unit-tested modules under `src/lib/seo/` and `src/lib/analytics/`. Route files and components only wire them up.
- **Metadata:** each page builds its metadata with one helper, `pageMetadata`, which sets the title, description, canonical, Open Graph and Twitter fields. Next's file conventions add the OG images, `sitemap.ts`, `manifest.ts` and the icons.
- **Umami proxy:** `src/app/stats/[...path]/route.ts` delegates to `createUmamiProxy`, a factory with injected `fetch`, so ANALYTICS-03 is a pure unit test.
- **Analytics:** the script tag is rendered in the root layout `<head>` only when `UMAMI_WEBSITE_ID` is set at build time. Click events are `data-umami-*` attributes built by one helper. Only `contact-submit` calls `window.umami?.track`.

**Tech Stack:** Next 16 App Router (`cacheComponents`, `ensureStatic = "navigation"`), `next/og`, React 19, Vitest, Playwright + axe, Lighthouse CI.

**Spec:** `specs/seo-analytics.md`. Also: `specs/overview.md` (env vars, CI, mock server), `specs/content.md` (project frontmatter), D-11, D-12, D-13, D-28, D-29, D-54.

**Depends on:** `siteUrl`/`robotsMetadata` (`src/lib/indexing.ts`), `rootTitle` (`src/lib/shell/titles.ts`), `renderOgImage`/`OG_IMAGE_SIZE` (`src/lib/og/og-image.tsx`), `clientIpFromForwardedFor` (`src/lib/client-ip.ts`), `INDEXABLE_PAGES` (`tests/e2e/support/pages.ts`), the mock server (`tests/mock-server/`), and `ExternalLink`/`ExternalButtonLink`.

## Facts checked on 2026-12-25 (Next 16.4.6)

- **Cache Components and route handlers:** a `GET` route handler that reads the request runs at request time. One that doesn't is prerendered (`01-getting-started/15-route-handlers.md` → "With Cache Components"). `new Date()` in a prerender is an error unless it is behind `connection()` or `use cache` (`08-caching.md` → "Random values and timestamps"). So the sitemap gets the build date from `next.config.ts` (`env.BUILD_DATE`), the same way `PROJECT_SLUGS` is inlined.
- **`lighthouse/run.ts` starts `pnpm start` without the mock server.** In Build B the dummy `UMAMI_WEBSITE_ID` makes every page request `/stats/script.js`, so without a mock Umami that request returns 503 and Best Practices drops (`errors-in-console`). overview.md already says Lighthouse runs with the mock server. Task 7 makes that true.
- **Card links:** the "View Project" button on the featured card links to `/projects/<slug>` (internal). The grid card has no button. The only link to a live site is the detail page's `ExternalButtonLink`.
- **`src/app/favicon.ico`** came with the scaffold (`d51c1be`, 16/32/48 px). It isn't a designed asset.
- **Project `summary`** is `text.max(120)` with no minimum, so a second project with a short summary would pass every check. SEO-01 iterates only the registered pages.
- **The contact E2E spec is `mode: "serial"`** and owns the shared Telegram mock. ANALYTICS-05 therefore goes in `tests/e2e/contact.spec.ts`, not in a parallel file.

## Global Constraints

- Description length 50–160 characters (SEO-01). Canonical = `alternates.canonical` = the path. `metadataBase` resolves it, so `/` gives the bare `<SITE_URL>` and `/about` gives `<SITE_URL>/about` (no trailing slash). The home URL is the bare origin everywhere: canonical, og:url, sitemap `<loc>`, JSON-LD `url` (ruling after Task 2).
- `og:title` = the full document title (`"Projects · David Katrinka"`; on `/` the root default `"David Katrinka · Junior Frontend Developer"`). `og:url` = the canonical. `og:type` is `website`, or `article` on `/projects/<slug>`. `twitter:card` = `summary_large_image`.
- OG images: 1200 × 630 PNG via `renderOgImage`. The byline is always `` `${profile.name} · ${profile.role}` ``.
- The root layout keeps `metadataBase`, `title`, `description` and `robots`, and gets no `openGraph` or `alternates`. Pages set those, so the 404 inherits no canonical.
- Umami script, exactly: `<script defer src="/stats/script.js" data-website-id="…" data-host-url="/stats" data-do-not-track="true">`, rendered as a server component. Not `next/script`.
- Proxy forwards only `GET script.js` → `${UMAMI_INTERNAL_URL}/script.js` and `POST api/send` → `${UMAMI_INTERNAL_URL}/api/send`. Request headers sent upstream: `User-Agent`, `X-Forwarded-For` = `clientIpFromForwardedFor(...)`, and `Content-Type: application/json` for send. No other request header is sent, and no upstream response header except `content-type` (send only) is passed back.
- Event names: `cv-open`, `project-live`, `project-code`, `social-click`, `contact-submit`. Data keys: `slug`, `network` (`github | linkedin | telegram | email`), `result` (`sent | invalid | rate-limited | failed`). Never personal data.
- UI copy goes in `content/ui-strings.ts`. Pages read content only through `@/lib/content`. Shared constants live in modules without a directive (the about carry-over: a constant exported from a `"use client"` module becomes a client reference).
- E2E titles start with the criterion ID. Anything that compares absolute URLs (SEO-01, -02, -04) is tagged `@launch`, where `SITE_URL` = `baseURL`.
- Naming per CLAUDE.md (`id-length`, `id-denylist`).

## Review Focus

1. **Umami is down or hangs:** pages must not break or stall. `send` → 204 and script → 503, each within a 5 s upstream timeout. Task 7: tests for a fetch that throws, a fetch that never resolves (fake timers), and an upstream 502.
2. **Hostile requests to `/stats`:** a send body over 16 KiB (by `Content-Length` or by actual length) → 413 and nothing forwarded. Paths `["api","send","x"]`, `["..","script.js"]`, `["script.js","extra"]`, `["API","send"]` → 404. Task 7.
3. **Upstream headers leak:** an upstream `Set-Cookie` or `Access-Control-*` must never reach the browser (ANALYTICS-02's "no response sets a cookie"). Task 7 unit test with an upstream response that carries `set-cookie`.
4. **A spoofed `X-Forwarded-For` chain** (`"1.1.1.1, 9.9.9.9"`) must forward only the rightmost entry, the same as the rate limiter. Task 7.
5. **Content that breaks SEO quietly:** a summary under 50 characters fails the build (Task 2, schema). A `</script>` inside JSON-LD text is escaped (Task 5). `UMAMI_WEBSITE_ID="  "` means analytics off (Task 8).

---

### Task 1: Spec and decision updates

**Files:**
- Modify: `specs/seo-analytics.md`, `specs/overview.md` (CI → Build B's `@launch` list), `specs/content.md:37` (summary length), `specs/decisions.md` (Analytics and SEO section)

- [ ] **Step 1: Edit `specs/seo-analytics.md`**
  - Events table: change `project-live`'s "Where" to "Detail → View Project (live link)". Cards link to the detail page, and Umami's pageview already counts that (D-55).
  - Favicon line: `icon.svg` (the "DK" monogram drawn as paths, Primary on Base) + `apple-icon` (180 × 180 PNG generated from the same paths with `next/og`) + `manifest.webmanifest`. `favicon.ico` is removed (D-57).
  - Proxy bullet list: add "Upstream timeout 5 s; `send` bodies over 16 KiB → 413; the script is cached in memory for 24 h and sent with `Cache-Control: public, max-age=86400`; every HTTP method reaches the handler, so anything not forwarded is 404 (D-58)."
  - Sitemap bullet: "`lastModified` = the build date, inlined as `BUILD_DATE` by `next.config.ts` (D-56)".
  - Add criterion **SEO-07** (e2e): "Every indexable page links `icon.svg` (`image/svg+xml`), an `apple-touch-icon` that returns a 180 × 180 PNG, and a manifest whose `theme_color` is `#171725`; each returns 200."
  - Replace "Content needed" with a table: meta descriptions (drafted in Task 2, **[check]** David to review), OG wording (Task 3, **[check]**), and the monogram (Task 6, **[check]**, interim paths drawn in code).
- [ ] **Step 2: Edit `specs/content.md:37`:** `summary` (50–120 chars; it is the page's meta description, SEO-01).
- [ ] **Step 3: Edit `specs/overview.md`.** In CI → Build B, change the `@launch` list to "SEO-03 true branch, SEO-01, SEO-02, SEO-04, SEO-06, ANALYTICS-02". ANALYTICS-04/05 don't depend on the build, so they run in Build A with the full suite.
- [ ] **Step 4: Add decisions to `specs/decisions.md` → Analytics and SEO**, each with the usual Context/Decision/Why lines and status Proposed:
  - **D-55** `project-live` only on the detail page's live link.
  - **D-56** Sitemap build date via `next.config` `env.BUILD_DATE`. Cache Components rejects `new Date()` in a prerender, and the alternative, `connection()`, would make the sitemap request-time.
  - **D-57** Icons drawn as SVG paths (no font in a favicon context), the apple icon generated with `next/og`, and the scaffold `favicon.ico` removed (overview anti-goal: "looks like an unfinished template").
  - **D-58** Proxy limits: a 5 s timeout. A failure is a thrown fetch, a timeout or an upstream status ≥ 500; any other upstream status is passed through. A 16 KiB body cap. The script cache. All methods routed, so the 404 rule holds.
- [ ] **Step 5: Commit** `docs(seo-analytics): decisions D-55..58, SEO-07, summary length, @launch list`

### Task 2: Page metadata (SEO-01)

**Files:**
- Create: `src/lib/seo/metadata.ts`, `src/lib/seo/metadata.test.ts`
- Modify: `content/ui-strings.ts` (add `seo` section), `src/lib/content/schemas.ts:113`, `src/lib/content/schemas.test.ts`, `src/app/page.tsx`, `src/app/projects/page.tsx`, `src/app/about/page.tsx`, `src/app/contact/page.tsx`, `src/app/projects/[slug]/page.tsx`
- Test: `tests/e2e/seo.spec.ts`

**Interfaces:**
- Produces: `pageMetadata(input: { path: string; title?: string; description: string; type?: "website" | "article" }, profile: Pick<Profile, "name" | "role">): Metadata` and `fullTitle(title: string | undefined, profile): string`. Later tasks use `uiStrings.seo.{projects,about,contact}Description`.

- [ ] **Step 1: Write failing unit tests** (`metadata.test.ts`, titles prefixed `SEO-01:`):
  - `pageMetadata({ path: "/about", title: "About me", description: D }, profile)` equals `{ title: "About me", description: D, alternates: { canonical: "/about" }, openGraph: { title: "About me · David Katrinka", description: D, url: "/about", type: "website" }, twitter: { card: "summary_large_image" } }`.
  - With no `title`: no `title` key, and `openGraph.title === "David Katrinka · Junior Frontend Developer"`.
  - `type: "article"` → `openGraph.type === "article"`.
  - A schema test: a project summary of 49 characters fails validation, and one of 50 passes.
- [ ] **Step 2: Run** `pnpm test -t SEO-01`. Expected: FAIL (module missing, summary accepted).
- [ ] **Step 3: Implement.**
  - `fullTitle` uses `rootTitle(profile)`: `.default` when there's no title, else `.template.replace("%s", title)`.
  - Schema: `summary: text.min(50).max(120)`.
  - Add `seo` to `ui-strings.ts`, verbatim:
    - `projectsDescription: "Projects by David Katrinka, junior frontend developer: React and TypeScript apps, with the code and the story behind each one."`
    - `aboutDescription: "About David Katrinka: a junior frontend developer at HTEC working in React and TypeScript. Skills, experience, education and CV."`
    - `contactDescription: "Get in touch with David Katrinka about a frontend role or a project. Send a message here, and he will reply by email."`
  - Each page swaps `export const metadata` for `generateMetadata` that awaits `getProfile()` and returns `pageMetadata(...)`:
    - `/`: no title, `profile.tagline`.
    - `/projects/[slug]`: keep its `notFound()` fallback; `title: project.title`, `description: project.summary`, `type: "article"`.
- [ ] **Step 4: Run** `pnpm test -t SEO-01`. Expected: PASS.
- [ ] **Step 5: Add the e2e test** `SEO-01: every indexable page has a unique title, a 50–160 character description and its canonical`, tagged `@launch`. For each `INDEXABLE_PAGES` entry:
  - `document.title` is unique across all of them.
  - `meta[name=description]` content length is between 50 and 160.
  - `link[rel=canonical]` href equals `new URL(path, baseURL).href`.
- [ ] **Step 6: Verify** with `pnpm build:launch && pnpm test:e2e --grep "SEO-01|SHELL-18|DETAIL-09"`. Expected: PASS. Titles must not change, because SHELL-18 checks them.
- [ ] **Step 7: Commit** `feat(seo): per-page description, canonical, Open Graph and Twitter metadata (SEO-01)`

### Task 3: OG images for the static pages (SEO-04)

**Files:**
- Create: `src/app/opengraph-image.tsx`, `src/app/projects/opengraph-image.tsx`, `src/app/about/opengraph-image.tsx`, `src/app/contact/opengraph-image.tsx`, `tests/e2e/support/og.ts`
- Modify: `tests/e2e/project-detail.spec.ts` (use the moved helper), `tests/e2e/seo.spec.ts`

**Interfaces:**
- Produces: `tests/e2e/support/og.ts` → `expectWorkingOgImage(page, request, origin: string): Promise<void>` (moved from project-detail.spec.ts, now also checks the size) and `pngSize(bytes: Buffer): { width: number; height: number }` (IHDR: width = `readUInt32BE(16)`, height = `readUInt32BE(20)`).

- [ ] **Step 1: Write the e2e test** `SEO-04: every indexable page has og:title, og:description, og:url, og:image and twitter:card, and the image is a 1200 × 630 PNG`, tagged `@launch`:
  - Each meta tag is present and non-empty.
  - `og:url` equals the canonical.
  - The image is fetched by path; status 200, `content-type` `image/png`, and `pngSize` is `{ width: 1200, height: 630 }`.
- [ ] **Step 2: Run** `pnpm build:launch && pnpm test:e2e --grep SEO-04`. Expected: FAIL on `/` (Next's file convention gives `/projects/portfolio` an image, but no other page has one).
- [ ] **Step 3: Implement** four route files, each modelled on `src/app/projects/[slug]/opengraph-image.tsx` (`size`, `contentType = "image/png"`, `alt`) and calling `renderOgImage` with the profile byline:
  - `/`: title `profile.name`, subtitle `profile.tagline`.
  - Other pages: title `uiStrings.<page>.title`, subtitle `uiStrings.seo.<page>Description`.
- [ ] **Step 4: Run** `pnpm build:launch && pnpm test:e2e --grep "SEO-04|DETAIL-09"`, then `pnpm build:prelaunch && pnpm test:e2e --grep DETAIL-09`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(seo): OG images for /, /projects, /about and /contact (SEO-04)`

### Task 4: Sitemap (SEO-02)

**Files:**
- Create: `src/lib/seo/sitemap.ts`, `src/lib/seo/sitemap.test.ts`, `src/app/sitemap.ts`
- Modify: `next.config.ts` (`env.BUILD_DATE: new Date().toISOString()`), `tests/e2e/seo.spec.ts`

**Interfaces:**
- Produces: `sitemapEntries(input: { origin: string; buildDate: string; projects: Pick<Project, "slug" | "startedOn" | "finishedOn">[] }): MetadataRoute.Sitemap`

- [ ] **Step 1: Write failing unit tests** (`SEO-02:`):
  - Origin `https://x.test`, one project `{ slug: "a", startedOn: "2026-01-01" }` and one with `finishedOn: "2026-03-01"`.
  - The entries are, in order: `https://x.test` (bare origin, same as the canonical), `/projects`, `/about`, `/contact`, then `https://x.test/projects/<slug>` for each project.
  - Static entries have `lastModified === buildDate`. Project entries use `finishedOn ?? startedOn`.
- [ ] **Step 2: Run** `pnpm test -t SEO-02`. Expected: FAIL.
- [ ] **Step 3: Implement** `sitemapEntries`. Then `app/sitemap.ts`: `sitemapEntries({ origin: siteUrl(process.env), buildDate: process.env.BUILD_DATE!, projects: await getProjects() })`. Throw if `BUILD_DATE` is unset, so a broken config fails the build.
- [ ] **Step 4: Run** `pnpm test -t SEO-02`. Expected: PASS.
- [ ] **Step 5: Add the e2e test** `SEO-02: sitemap.xml lists exactly the indexable pages and every project, and no 404 URL`, tagged `@launch`:
  - Status 200, `content-type` matches `xml`.
  - The `<loc>` set equals `/`, `/projects`, `/about`, `/contact` plus `/projects/<slug>` for each `content/projects/*.mdx`, all on `baseURL`.
  - No `NOT_FOUND_PAGES` path appears.
- [ ] **Step 6: Run** `pnpm build:launch && pnpm test:e2e --grep SEO-02`. Expected: PASS.
- [ ] **Step 7: Commit** `feat(seo): sitemap.xml from the content layer (SEO-02)`

### Task 5: JSON-LD (SEO-05)

**Files:**
- Create: `src/lib/seo/json-ld.ts`, `src/lib/seo/json-ld.test.ts`, `src/components/json-ld.tsx`
- Modify: `src/app/page.tsx`, `src/app/about/page.tsx`, `src/app/projects/[slug]/page.tsx`, `tests/e2e/seo.spec.ts`

**Interfaces:**
- Produces:
  - `personJsonLd(profile: Profile, origin: string)`. Shape: `{ "@context": "https://schema.org", "@type": "Person", name, jobTitle: role, url: origin, image: origin + avatar.src, sameAs: https socials, email }`.
  - `creativeWorkJsonLd(project: Project, profile: Profile, origin: string)`. Shape: `{ "@context", "@type": "CreativeWork", name: title, description: summary, dateCreated: startedOn, author: { "@type": "Person", name, url }, url: origin + "/projects/" + slug, codeRepository?: links.repo }`.
  - `serializeJsonLd(data: object): string`.
  - `<JsonLd data={object} />`, a server component rendering `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />`.

- [ ] **Step 1: Write failing unit tests** (`SEO-05:`):
  - Person fields as above. `sameAs` drops a non-https value.
  - CreativeWork without `links.repo` has no `codeRepository` key.
  - `serializeJsonLd({ name: "</script><b>" })` contains no `<`, the output uses `\u003c`, and `JSON.parse` of it round-trips.
- [ ] **Step 2: Run** `pnpm test -t SEO-05`. Expected: FAIL.
- [ ] **Step 3: Implement.** `serializeJsonLd` = `JSON.stringify(data).replace(/</g, "\\u003c")`. Render `<JsonLd>` at the top of the page content, using `siteUrl(process.env)` for the origin, on `/` and `/about` (Person) and `/projects/[slug]` (CreativeWork).
- [ ] **Step 4: Run** `pnpm test -t SEO-05`. Expected: PASS.
- [ ] **Step 5: Add the e2e test** `SEO-05: / and /about have one Person, the project page a CreativeWork`, untagged (Build A):
  - Parse every `script[type="application/ld+json"]`.
  - `/` and `/about` each have exactly one block, with `@type` "Person", `name` "David Katrinka" and `jobTitle` "Junior Frontend Developer".
  - `/projects/portfolio` has `@type` "CreativeWork" with `name` "Portfolio".
- [ ] **Step 6: Run** `pnpm build:prelaunch && pnpm test:e2e --grep "SEO-05|FOUND-02"`. Expected: PASS, with no CSP violation (data blocks don't execute).
- [ ] **Step 7: Commit** `feat(seo): Person and CreativeWork JSON-LD (SEO-05)`

### Task 6: Favicon set and manifest (SEO-07)

**Files:**
- Create: `src/lib/seo/monogram.ts` (directive-free: the path data and the colours), `src/app/icon.svg`, `src/app/apple-icon.tsx`, `src/app/manifest.ts`
- Delete: `src/app/favicon.ico`
- Test: `tests/e2e/seo.spec.ts`

**Interfaces:**
- Produces: `MONOGRAM = { viewBox: "0 0 32 32", paths: string[], strokeWidth: number, foreground: "#55f284", background: "#171725" }`.

- [ ] **Step 1: Write the e2e test** `SEO-07: favicon, apple-touch-icon and manifest`, untagged. On `/`:
  - `link[rel=icon][type="image/svg+xml"]` exists and its href returns 200.
  - `link[rel=apple-touch-icon]` returns 200 `image/png`, and `pngSize` is 180 × 180.
  - `link[rel=manifest]` returns JSON with `theme_color` `#171725`.
  - No `link[rel=icon]` points at `favicon.ico`.
- [ ] **Step 2: Run** `pnpm build:prelaunch && pnpm test:e2e --grep SEO-07`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `icon.svg`: a Base rounded square, with "DK" drawn as stroked paths in Primary. Use no `<text>`, because a favicon gets no web font.
  - `apple-icon.tsx`: `size = { width: 180, height: 180 }`, an `ImageResponse` with an inline `<svg>` built from `MONOGRAM`.
  - `manifest.ts`: `name` = `` `${profile.name} · ${profile.role}` ``, `short_name` = `profile.name`, `start_url: "/"`, `display: "browser"`, `theme_color` and `background_color` `#171725`, icons `/icon.svg` (`any`, `image/svg+xml`) and `/apple-icon` (`180x180`, `image/png`).
  - Keep `icon.svg` and `MONOGRAM` drawing the same shapes: `icon.svg` is a static file, so copy the paths into it.
- [ ] **Step 4: Run** `pnpm build:prelaunch && pnpm test:e2e --grep "SEO-07|FOUND-02"`. Expected: PASS. FOUND-02 must stay green: no console error and no CSP violation from the manifest (`default-src 'self'` covers it).
- [ ] **Step 5: Commit** `feat(seo): DK monogram icon, apple icon and web manifest (SEO-07)`

### Task 7: `/stats` proxy and mock Umami (ANALYTICS-03)

**Files:**
- Create: `src/lib/analytics/umami-proxy.ts`, `src/lib/analytics/umami-proxy.test.ts`, `src/app/stats/[...path]/route.ts`
- Modify: `tests/mock-server/server.ts`, `playwright.config.ts` (webServer env `UMAMI_INTERNAL_URL: MOCK_SERVER_URL`), `lighthouse/run.ts` (spawn the mock server like `pnpm start`; pass `UMAMI_INTERNAL_URL`; stop both process groups)

**Interfaces:**
- Consumes: `clientIpFromForwardedFor(header: string | null): string`.
- Produces:
  - `createUmamiProxy(options: { upstreamUrl: string; fetch: typeof fetch; now?: () => number; timeoutMs?: number }): (request: Request, path: string[]) => Promise<Response>`.
  - Constants `SCRIPT_CACHE_SECONDS = 86_400`, `SEND_BODY_LIMIT_BYTES = 16_384`, `UPSTREAM_TIMEOUT_MS = 5_000`.

- [ ] **Step 1: Write failing unit tests** (all `ANALYTICS-03:`). The fake `fetch` records its calls.
  - `GET ["script.js"]` fetches `http://umami.test/script.js` with `User-Agent` and `X-Forwarded-For: 9.9.9.9` (from `"1.1.1.1, 9.9.9.9"`). It returns 200 `application/javascript` with `Cache-Control: public, max-age=86400`.
  - A second GET within 24 h (injected `now`) makes no new upstream call. After 24 h + 1 ms it fetches again.
  - `POST ["api","send"]` forwards the body unchanged with `Content-Type: application/json` and returns the upstream status and body.
  - Paths `[]`, `["api","send","x"]`, `["..","script.js"]`, `["script.js","extra"]`, `["API","send"]` → 404. So do a POST to `["script.js"]`, a GET to `["api","send"]` and a PUT to either. None of them calls `fetch`.
  - An upstream that throws, times out (fake timers past 5 s) or returns 502 → send 204 and script 503 with `Cache-Control: no-store`.
  - An upstream response with `set-cookie` and `access-control-allow-origin` headers → the proxied response has neither.
  - A send with `Content-Length: 20000`, or a 20 000-byte body with no length header → 413, and `fetch` isn't called.
  - The `Cookie` and `Authorization` request headers aren't forwarded.
- [ ] **Step 2: Run** `pnpm test -t ANALYTICS-03`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `umami-proxy.ts`:
    - Build fresh `Response`s. Only `content-type` from upstream is kept.
    - Use `AbortSignal.timeout(timeoutMs)`.
    - Keep the script cache in the factory's closure.
  - `route.ts`:
    - Create one proxy with `upstreamUrl: process.env.UMAMI_INTERNAL_URL ?? "http://umami:3000"` and the global `fetch`.
    - Export `handler as GET, POST, PUT, PATCH, DELETE`, where `handler(request, { params })` awaits `params.path`.
  - Mock server:
    - `GET /script.js` → 200 `application/javascript`, empty body.
    - `POST /api/send` → 200 `{}`.
    - Keep `/__mock/*` free of these paths.
- [ ] **Step 4: Run** `pnpm test -t ANALYTICS-03`. Expected: PASS.
- [ ] **Step 5: Verify the build and route at runtime.**
  - Run `pnpm build:prelaunch`. The build must succeed, and the route must be listed as dynamic (ƒ).
  - Then, with `node tests/mock-server/server.ts &` and `UMAMI_INTERNAL_URL=http://127.0.0.1:3101 PORT=3100 pnpm start &`:
    - `curl -si 127.0.0.1:3100/stats/script.js` → 200 with `cache-control: public, max-age=86400`.
    - `curl -si -X POST 127.0.0.1:3100/stats/api/send -d '{}'` → 200.
    - `curl -si 127.0.0.1:3100/stats/x` → 404.
  - Stop both processes by their PIDs.
- [ ] **Step 6: Commit** `feat(analytics): first-party /stats proxy to Umami with a mock for E2E and Lighthouse (ANALYTICS-03)`

### Task 8: Umami script tag (ANALYTICS-01, ANALYTICS-02)

**Files:**
- Create: `src/lib/analytics/config.ts`, `src/lib/analytics/config.test.ts`, `tests/e2e/analytics.spec.ts`
- Modify: `src/app/layout.tsx` (`<head>`)

**Interfaces:**
- Produces: `umamiScriptAttributes(env: { UMAMI_WEBSITE_ID?: string }): { src: "/stats/script.js"; "data-website-id": string; "data-host-url": "/stats"; "data-do-not-track": "true" } | null`

- [ ] **Step 1: Write failing unit tests** (`ANALYTICS-01:` / `ANALYTICS-02:`):
  - `undefined`, `""` and `"  "` → `null`.
  - `" abc "` → `data-website-id: "abc"`, with the other attributes exactly as typed above.
- [ ] **Step 2: Run** `pnpm test -t ANALYTICS-0`. Expected: FAIL.
- [ ] **Step 3: Implement** the helper. In the layout `<head>`, after the sidebar init script, render `{attributes ? <script defer {...attributes} /> : null}`.
- [ ] **Step 4: Run** `pnpm test -t ANALYTICS-0`. Expected: PASS.
- [ ] **Step 5: Write the e2e tests in `analytics.spec.ts`:**
  - `ANALYTICS-01: without UMAMI_WEBSITE_ID there is no script and no /stats request`, untagged. Visit every `SHELL_PAGES` path. There's no `script[src="/stats/script.js"]`, and no request URL path starts with `/stats/`.
  - `ANALYTICS-02: one deferred first-party script, no other origin, no cookies`, tagged `@launch`. Visit every `SHELL_PAGES` path:
    - `script[src="/stats/script.js"]` count is 1 and it has `defer`, `data-host-url="/stats"` and `data-do-not-track="true"`.
    - Every request's origin is `baseURL`'s.
    - `document.cookie === ""`.
    - No response has a `set-cookie` header (`response.headerValue("set-cookie")` is `null`).
    - The `/stats/script.js` response is 200.
- [ ] **Step 6: Run** `pnpm build:prelaunch && pnpm test:e2e --grep "ANALYTICS-01|FOUND-02"`, then `pnpm build:launch && pnpm test:e2e --grep @launch`. Expected: PASS.
- [ ] **Step 7: Commit** `feat(analytics): Umami script tag when UMAMI_WEBSITE_ID is set (ANALYTICS-01, -02)`

### Task 9: Click-event attributes (ANALYTICS-04)

**Files:**
- Create: `src/lib/analytics/events.ts`, `src/lib/analytics/events.test.ts`
- Modify: `src/components/external-link.tsx`, `src/components/button-link.tsx` (`ExternalButtonLink`), `src/components/shell/site-footer.tsx`, `src/components/about/about-intro.tsx`, `src/components/project-detail/project-header.tsx`
- Test: `tests/e2e/analytics.spec.ts`

**Interfaces:**
- Produces:
  - `type AnalyticsEvent = "cv-open" | "project-live" | "project-code" | "social-click" | "contact-submit"`.
  - `type SocialNetwork = "github" | "linkedin" | "telegram" | "email"`.
  - `type UmamiEventAttributes = { "data-umami-event": AnalyticsEvent } & Record<`data-umami-event-${string}`, string>`.
  - `umamiEventAttributes(event: AnalyticsEvent, data?: Record<string, string>): UmamiEventAttributes`.
  - `ExternalLink` and `ExternalButtonLink` take an optional `analytics?: UmamiEventAttributes`, spread onto the `<a>`.

- [ ] **Step 1: Write failing unit tests** (`ANALYTICS-04:`):
  - `umamiEventAttributes("social-click", { network: "github" })` → `{ "data-umami-event": "social-click", "data-umami-event-network": "github" }`.
  - With no data, only the event key is returned.
- [ ] **Step 2: Run** `pnpm test -t ANALYTICS-04`. Expected: FAIL.
- [ ] **Step 3: Implement and wire up.**
  - Footer and About socials: add a `network` to each entry. The mailto `<a>`s get `{...umamiEventAttributes("social-click", { network: "email" })}`.
  - Detail page: live link → `project-live` + `slug`. Code link → `project-code` + `slug`.
  - View CV: switch to the helper (`cv-open`).
- [ ] **Step 4: Run** `pnpm test -t ANALYTICS-04`. Expected: PASS.
- [ ] **Step 5: Add the e2e test** `ANALYTICS-04: tracked links carry their data-umami attributes`, untagged:
  - Footer GitHub, LinkedIn, Telegram and Email links → `social-click` + the matching network.
  - The same four on `/about`.
  - `/about` View CV → `cv-open`.
  - `/projects/portfolio` View Code → `project-code` + `slug="portfolio"`.
  - If the content has a live link (reuse the `hasLiveLink` frontmatter check from project-detail.spec.ts), View Project → `project-live` + `slug`; otherwise assert no `[data-umami-event="project-live"]` exists.
  - No element carries a `data-umami-event-*` value equal to the profile email.
- [ ] **Step 6: Run** `pnpm build:prelaunch && pnpm test:e2e --grep "ANALYTICS-04|SHELL-13|ABOUT"`. Expected: PASS.
- [ ] **Step 7: Commit** `feat(analytics): data-umami event attributes on tracked links (ANALYTICS-04)`

### Task 10: `contact-submit` event (ANALYTICS-05)

**Files:**
- Create: `src/lib/analytics/track.ts`, `src/lib/analytics/track.test.ts`, `src/types/umami.d.ts`
- Modify: `src/components/contact/contact-form.tsx` (`handleSubmit`), `tests/e2e/contact.spec.ts`

**Interfaces:**
- Consumes: `AnalyticsEvent` from Task 9, `ContactActionState` (`src/lib/contact/types.ts`).
- Produces:
  - `trackEvent(event: AnalyticsEvent, data?: Record<string, string>): void`. It calls `window.umami?.track(event, data)` and swallows any throw. A global `Window.umami?: { track(event: string, data?: Record<string, string>): void }` declaration goes in `src/types/umami.d.ts`.
  - `contactSubmitResult(state: ContactActionState): "sent" | "invalid" | "rate-limited" | "failed" | null` (`idle` → `null`).

- [ ] **Step 1: Write failing unit tests** (`ANALYTICS-05:`):
  - `trackEvent` is a no-op when `window.umami` is undefined, and when `track` throws.
  - With a stub, it is called with `("contact-submit", { result: "sent" })`.
  - `contactSubmitResult` maps each status, and `idle` → `null`.
- [ ] **Step 2: Run** `pnpm test -t ANALYTICS-05`. Expected: FAIL.
- [ ] **Step 3: Implement.** In `handleSubmit`, after `nextState` is settled (including the catch → `failed`), track once: `const result = contactSubmitResult(nextState); if (result) trackEvent("contact-submit", { result });`.
  - Client-side validation failures don't track: the action never ran (spec: "after the action resolves").
- [ ] **Step 4: Run** `pnpm test -t ANALYTICS-05`. Expected: PASS.
- [ ] **Step 5: Add the e2e test** `ANALYTICS-05: a sent message tracks contact-submit once, without personal data`, inside the serial contact spec:
  - Before `goto`, `page.addInitScript` installs `window.umami = { track: (...args) => window.__umamiCalls.push(args) }`.
  - Submit valid values through the mock (`ok` mode), and wait for the sent heading.
  - `__umamiCalls` deep-equals `[["contact-submit", { result: "sent" }]]`.
  - `JSON.stringify(calls)` contains none of the submitted name, email or message.
- [ ] **Step 6: Run** `pnpm build:prelaunch && pnpm test:e2e tests/e2e/contact.spec.ts`. Expected: PASS.
- [ ] **Step 7: Commit** `feat(analytics): track contact-submit after the action resolves (ANALYTICS-05)`

### Task 11: Full verification, SEO-06 and ticks

**Files:**
- Modify: `specs/seo-analytics.md` (tick SEO-01, -02, -04 … -07, ANALYTICS-01 … -05)

- [ ] **Step 1: Run** `pnpm verify`. Expected: exit 0. Lighthouse SEO is ≥ 0.95 on every indexable URL, mobile and desktop, in Build B (SEO-06), and Best Practices is unchanged. If `/projects` mobile Performance dips (the thinnest margin, D-49), check whether the new `<head>` script delays LCP before touching anything else.
- [ ] **Step 2: Tick** the criteria in `specs/seo-analytics.md`. Add a verification note to SEO-06 with the median SEO scores from `.lighthouseci/`.
- [ ] **Step 3: Commit** `docs: tick SEO-01..07 and ANALYTICS-01..05`
- [ ] **Step 4: Production follow-up (not a code step, list it in the PR body):** set `UMAMI_WEBSITE_ID` (build) and `UMAMI_INTERNAL_URL` (runtime) in Coolify once the Umami service exists (OPS-05).
