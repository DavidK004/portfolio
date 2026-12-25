# Decisions

Each entry: the decision, the alternatives considered, and why. "David" = decided by the site owner in the 2026-11-28
interview. "Proposed" = Claude's call during the same session, open to change. To change a decision, edit it here
first, then the affected specs (see CLAUDE.md).

## Product

### D-01 Positioning: Junior Frontend Developer (React/TypeScript), David
- **Alternatives:** keep "Full-Stack Developer" as in the design, with React as one of several strengths.
- **Why:** it matches the roles David is applying for and the stack the site is built with. ESP32, Django and Vue appear as range
  (skills, projects), not as the headline. As a result, the hero copy, Featured Skills and footer text change from the design.

### D-09 One project at launch (the portfolio itself), David
- **Alternatives:** wait for several projects; ship placeholder projects.
- **Why:** an honest, complete case study beats placeholders, and more projects get added after launch. Consequences (proposed):
  `featured` flag with a fallback to the newest; "All Projects" and "More Projects" are hidden when empty; "View Project" and "View Code"
  render only when the link exists.

### D-10 English only, David
- **Alternatives:** English + Serbian with `next-intl`, locale-prefixed routes and hreflang.
- **Why:** the audience reads English, and it means half the content work. All UI text is kept in `content/ui-strings.ts`, so adding a locale later is contained.

### D-24 Email shown publicly as a `mailto:` link, David
- **Alternatives:** hide the email and route the "Email" link to `/contact`.
- **Why:** recruiters often prefer email. Use a dedicated job-search address to contain scraper spam.

## Architecture

### D-02 Next.js (App Router) + TypeScript + Tailwind CSS v4, Proposed (user default kept)
- **Alternatives:** Astro + React islands (ships almost zero JS, so Lighthouse is easier); Vite React SPA (worse SEO and first paint); React Router v7 framework mode.
- **Why:** the site is a showcase of React/Next.js skills to recruiters, and a statically rendered Next.js site reaches Lighthouse 95+.
  Astro's main benefit doesn't outweigh showing the framework David is applying to work with.

### D-03 Node server (standalone) in Docker on Coolify, not static export, David
- **Alternatives:** `output: "export"` served by Nginx, with the contact form sent to a third-party form service or a separate small service.
- **Why:** the contact form runs as a Server Action in the same app (shows full Next.js use), and image optimization works.
  Pages are still prerendered, so speed is the same as static. Cost: one Node process (~100–150 MB of the VPS's 12 GB).

### D-07 Content in the repo (MDX + typed TS), behind a data layer, David
- **Alternatives:** Postgres on Coolify with an admin UI (needs auth, uploads, backups, migrations, ISR, a seeded DB in CI);
  headless CMS (Payload/Strapi) as another service.
- **Why:** projects are added a few times a year, and commit → CI → deploy is a fine workflow. A database showcases backend skills,
  which this site deliberately doesn't lead with, and adds failure points. The `src/lib/content` layer keeps a later switch to a DB contained.

### D-08 MDX tooling: `@next/mdx`, Proposed
- **Alternatives:** `next-mdx-remote`, Velite, content-collections.
- **Why:** official and has no extra build step. Each `.mdx` exports a `frontmatter` object validated by Zod in the data layer.
  **The builder may switch** to content-collections if listing/validating frontmatter with `@next/mdx` proves awkward, but must update this entry first.
- **Amended:** listing uses `fs.readdir(content/projects)` + ``import(`…/${slug}.mdx`)`` (the exported `frontmatter` is validated by Zod); no extra MDX tooling is needed.

### D-26 pnpm, Node 24 LTS, Proposed
- **Alternatives:** npm, Bun; Node 22.
- **Why:** pnpm gives a strict, fast lockfile workflow with a good CI cache. Node 24 is the current Active LTS.

### D-27 Icons: Font Awesome Free (solid + brands) as inline SVG; skill logos from Simple Icons, Proposed
- **Alternatives:** Lucide (lighter, but looks different from the design); FA web font (render-blocking CSS, larger).
- **Why:** the design appears to use Font Awesome solid icons (house, folder, user, address-card, paper-plane, eye, code,
  arrow-up-right-from-square). Inline SVG per icon means no font and no runtime CSS. Simple Icons is CC0 and covers tech logos.

### D-32 Inter via `next/font`, Proposed
- **Why:** it matches the PNGs, is self-hosted at build time (no Google request at runtime, so no privacy issue), and has no layout shift.

### D-40 Content getters are cached with "use cache" under Cache Components, Proposed
- **Context:** `next.config.ts` sets `cacheComponents: true` and the root layout exports `ensureStatic = "navigation"`, so every route must be fully prerendered. Async `fs` reads during rendering count as uncached data, which `"navigation"` rejects even behind `<Suspense>`.
- **Decision:** `src/lib/content/load.ts` keeps `loadContent()` as an uncached, module-memoized promise (the memo is cleared on rejection, so a fixed file is picked up in dev). `src/lib/content/index.ts` wraps it in one private `"use cache"` function with `cacheLife("max")`; every getter except `getProjectBody` derives from that cached graph with pure helpers. `getProjectBody(slug)` isn't cached, because a `use cache` return value must be serializable and an MDX component is a function: it checks the slug against the cached graph, then uses the template-literal `import()`, which Next treats as a module import that completes during prerender. Vitest aliases `next/cache` to a no-op stub (`tests/unit/next-cache-stub.ts`), since the real `cacheLife()` throws outside Next.
- **Alternatives:** `"use cache"` on each getter (12 cache entries for one data source, same result); sync `fs` only (`readdirSync`) relying on "predictable values" (works, but couples the loader to sync I/O and breaks if the content source ever becomes async, e.g. a DB per D-07); `ensureStatic` relaxed (gives up the all-static rule).
- **Why:** one cache boundary, the loader stays testable without Next, and a future DB swap stays inside `src/lib/content`.

## Contact

### D-04 Contact form delivers to Telegram, David
- **Alternatives:** email via an SMTP provider (Brevo/Resend/Postmark: needs a domain for SPF/DKIM, and VPS IPs land in spam);
  third-party form service (sends visitor data to a third party); storing in a DB.
- **Why:** instant phone notification, no deliverability problems, works before the domain exists, and only needs outbound HTTPS.
  Sent as plain text (no `parse_mode`), so visitor input can't inject formatting. David replies by email to the address in the message.

### D-05 Spam protection: honeypot + minimum time + per-IP rate limit + server-side validation, Proposed
- **Alternatives:** reCAPTCHA / hCaptcha / Turnstile (third-party scripts, privacy, cookies, Lighthouse cost); nothing.
- **Why:** this stops typical bots without third parties or cookies. The rate limit is in memory, which is fine for a single container
  (it resets on deploy). **Fallback if spam gets through:** add ALTCHA (self-hosted proof-of-work, no cookies).

### D-06 Messages are not stored, Proposed (confirmed with D-04)
- **Why:** no database to secure or back up. If Telegram fails, the visitor sees an error with a `mailto:` fallback, so nothing is lost silently.

### D-21 Visible labels above form fields (deviation from design), Proposed
- **Alternatives:** placeholder-only (as designed, fails WCAG 1.3.1 / 3.3.2 because placeholders disappear); floating labels.
- **Why:** simplest accessible option. Placeholders remain as example text.

### D-51 Minimum-time check uses time on the form measured on the client, Proposed
- **Context:** the spec stamped `renderedAt` on the server render, but `/contact` is prerendered (D-40), so the "server render" is the build. Next also rejects `Date.now()` during prerender. And comparing a client timestamp with the server clock silently drops real messages from visitors whose clock runs ahead (D-06 forbids silent loss).
- **Decision:** the client records `performance.now()` on mount, and on submit sends `elapsedMs` = time since mount. The server drops (`sent`, no Telegram) when `elapsedMs < CONTACT_MIN_SUBMIT_MS`. A missing or invalid `elapsedMs` (no JS, or a submission replayed before hydration) skips this check; the honeypot and the rate limit still apply.
- **Alternatives:** a server timestamp (impossible on a static page; needs a dynamic hole); a signed token from a route handler (an extra request and secret for little gain over the honeypot).
- **Why:** a duration has no clock to disagree about, and the page stays fully prerendered.

### D-52 The JS path calls the Server Action from `onSubmit`, Proposed
- **Context:** `<form action={sendContactMessage}>` alone resets uncontrolled fields after submission, cannot be blocked by client validation, and turns a transport error into an error boundary.
- **Decision:** `useActionState(sendContactMessage)` only supplies the no-JS `<form action>` and its server-rendered result. With JS, `onSubmit` prevents the default, validates, and calls the action in `startTransition`. While sending, the button is `aria-disabled` instead of `disabled`, so keyboard focus stays on it (a disabled focused button drops focus to `<body>`), and `onSubmit` ignores a second submit.
- **Alternatives:** `<form action>` for both paths (the problems above); a native `disabled` button (loses focus).
- **Why:** React resets uncontrolled forms after a `<form action>` submission, client validation must block the request (CONTACT-04), and a thrown transport error must become `failed`, not an error boundary.

### D-53 The 404 page's robots tag and title come from Next's 404 handling, Proposed
- **Context:** the built-in 404 had two robots tags (Next's injected `noindex` and the layout's `noindex, nofollow` when indexing is off), two `<title>` elements, and global inline `body` styles.
- **Decision:** root `app/not-found.tsx` exports `metadata = { title, robots: null }`.
  - `robots: null` drops the layout's robots tag, so only the `noindex` Next injects for every 404 response remains. That satisfies "noindex regardless of `ALLOW_INDEXING`" with one tag.
  - Both 404s are the prerendered root 404 with the title in the first HTML (D-54), so the unknown-slug title no longer arrives with streamed metadata.
  - The test registry marks 404 pages `notFound: true`. Those are excluded from the title-uniqueness check and from SEO-03, and NF-03 covers their robots tag.
- **Alternatives:** `robots: { index: false, follow: false }` (two tags); `global-not-found.js` (experimental; bypasses the shell, but the spec wants the 404 inside it).
- **Why:** one robots tag and one title, no global styles, and the 404 stays inside the shell.

### D-54 Unknown project slugs are rewritten to the 404 page by a Proxy allowlist, David
- **Context:** under Cache Components, the request-time `notFound()` from D-47 returned 404 with an empty `<body>` (client-rendered, blank without JS, no sidebar toggle). Next's `streaming.md` recommends Proxy for request-time 404s. Next 16.5.2 also changed the RSC 404 that D-47 relied on (Dependabot PR #20).
- **Decision:** `src/proxy.ts` matches `/projects/:slug/:path*` and rewrites slugs that aren't in the build-time list (`PROJECT_SLUGS`, from `content/projects/*.mdx` file names in `next.config.ts`) to `/__unknown-project`. The prerendered root 404 then answers, fully server-rendered, with status 404. `notFound()` stays in the page, `generateMetadata` and `opengraph-image` as a fallback. Unknown slugs never reach a request-time render, so the custom ISR cache handler and its Next-internal imports are removed. The image optimizer and the regenerated `/_not-found` use Next's default cache. `PROJECT_SLUGS` is computed once when `next.config` loads, so under `pnpm dev` a new `content/projects/<slug>.mdx` 404s until dev restarts; production can't drift, because the build reads the same directory.
- **Amendment (SEO-04):** `/projects/opengraph-image` (the index page's social image) is not a slug, so `isUnknownProjectPath` lets exactly that path through. Next's hash is a query string, not part of the path, so `/projects/opengraph-image-<anything>` is still an unknown slug and 404s. A project can't use the slug `opengraph-image`.
- **Alternatives:** D-47 as it was (empty body, Next internals); exempting the unknown-slug URL from the shell criteria; `next.config` rewrites (path-to-regexp can't express "not in this list").
- **Why:** it gives the documented framework path and a real 404 without JS, and removes the upgrade risk.

## Analytics and SEO

### D-11 Umami, self-hosted on Coolify, proxied through the site, David
- **Alternatives:** GoatCounter (lighter, weaker events); Plausible CE (needs ClickHouse, ~1–2 GB RAM); Google Analytics (cookies, banner); none.
- **Why:** cookieless, no personal data, so no banner; one-click on Coolify; ~2 KB script. Proxying `/stats/*` through the site means Umami
  never needs a public hostname (the dashboard stays Tailscale-only), and requests are first-party.

### D-12 Analytics events via `data-umami-event` attributes, Proposed
- **Why:** no custom JS for click events. Only the contact result needs a `window.umami?.track` call. Events are listed in seo-analytics.md.

### D-13 Not indexed until the real domain is live, Proposed
- **Why:** prevents the `sslip.io` URL being indexed as the canonical site. Controlled by `ALLOW_INDEXING`.

### D-28 Lighthouse SEO category not asserted for the 404 URL, Proposed
- **Why:** Lighthouse's SEO audit fails any non-2xx status by design. The other three categories are still asserted at ≥ 95.
- Lighthouse aborts on non-2xx responses, so `collect.settings.ignoreStatusCode` is `true`. This is safe for the indexable URLs, because their SEO assertion (`http-status-code`) still fails a page that stops returning 2xx.
- Assertions move to an `assertMatrix`: the indexable URLs assert all four categories, and the 404 URL asserts three.
- The 404 page's Best Practices sits at 0.96, because `errors-in-console` always reports the document's own 404 (measured 2026-12-24). That leaves one point of margin.

### D-55 `project-live` is only on the detail page's live link, Proposed
- **Context:** project cards link to the detail page, not to the live site.
- **Decision:** the `project-live` event sits only on Detail → View Project.
- **Why:** a card click is a pageview of the detail page, which Umami already counts. A second event would double-count.

### D-56 Sitemap build date comes from `next.config` `env.BUILD_DATE`, Proposed
- **Context:** the sitemap needs a `lastModified` date.
- **Decision:** `next.config.ts` sets `env.BUILD_DATE`, and the sitemap reads it.
- **Alternatives:** `new Date()` in the sitemap; `connection()`.
- **Why:** Cache Components rejects `new Date()` in a prerender, and `connection()` would make the sitemap request-time.

### D-57 Icons drawn as SVG paths, apple icon from `next/og`, `favicon.ico` removed, Proposed
- **Decision:** the "DK" monogram is drawn as paths (no font in a favicon context). `apple-icon` is generated with `next/og` from the same paths. The scaffold `favicon.ico` is deleted.
- **Why:** one source for both icons. A leftover template favicon is the overview anti-goal "looks like an unfinished template".

### D-58 `/stats` proxy limits, Proposed
- **Decision:** a 5 s upstream timeout. A failure is a thrown fetch, a timeout or an upstream status ≥ 500; any other upstream status is passed through. A 16 KiB cap on `send` bodies (413). The script is cached in memory for 24 h. Every HTTP method is routed to the handler. Umami's tracker delays tracked non-`_blank` link clicks (the `mailto:` Email links) until the send resolves; with Umami hung this is bounded by the 5 s timeout. `/stats/*` answers even when `UMAMI_WEBSITE_ID` is unset (no page requests it; harmless).
- **Why:** a hung or broken Umami must never stall or break a page. Routing all methods keeps the rule that anything not forwarded is 404.

## UI and design deviations

### D-14 Motion: subtle and CSS-only, David
- **Alternatives:** the Motion library (page transitions, staggered entrances: +30–40 KB JS, LCP risk); no motion.
- **Why:** a polished feel with almost no JS. Reveal is IntersectionObserver + CSS classes. `prefers-reduced-motion` turns all of it off.

### D-15 Under 1024 px: top bar + drawer, David
- **Alternatives:** bottom tab bar (one-tap nav, but new design work, competes with browser chrome, and hides the name/status).
- **Why:** keeps name and status always visible, and reuses the sidebar design.

### D-16 Desktop collapse arrow = 72 px icon rail, remembered in `localStorage`, Proposed
- **Alternatives:** remove the arrow; collapse to fully hidden.
- **Why:** gives the designed arrow a purpose. `localStorage` is functional storage, so no consent is needed. A tiny inline script applies the state before paint, so there is no flash.

### D-42 The drawer is a native `<dialog>` with invoker commands and a CSS scroll lock, Proposed
- **Alternatives:** a focus-trap library; a `div` with `role="dialog"` and `inert` management.
- **Why:** no dependency, it opens without JS (`command="show-modal"`), focus restores to the invoker natively, and `html:has(dialog[open])`
  locks scroll with no JS. The script adds the focus wrap, `aria-expanded`, the backdrop-click and invoker fallbacks, and closing at ≥ 1024 px. Closing at ≥ 1024 px is script-only: without JS, a drawer opened by the invoker stays open (still dismissible with Esc, backdrop or the close button) when the window is widened.

### D-43 Scroll reveal triggers on the element's top edge, not on a visibility ratio, Proposed
- **Alternatives:** keep `threshold: 0.15` (a section taller than the viewport ÷ 0.15, about 6.7 viewport heights, as at 400% zoom, never reaches 15% visible and stays hidden forever); a lower threshold (still height-dependent).
- **Why:** `threshold: 0` with `rootMargin: 0 0 -15% 0` reveals once the element's top is 15% into the viewport, whatever its height.

### D-46 Reveal hides only what is entirely below the viewport on mount, with a fully-visible fallback (amends D-43), Proposed
- **Decision:** the server renders reveal sections visible. On mount, `<Reveal>` measures its element: if it's inside or above the viewport on mount (its top is above the bottom edge of the viewport), it's marked revealed and never hidden. Otherwise, entirely below the fold, it's hidden and observed by two observers: the D-43 trigger (`threshold: 0`, `rootMargin: 0 0 -15% 0`) and a fallback (`threshold: 1`, no margin). Whichever fires first reveals it, and both disconnect.
- **Alternatives:** keep hiding every section from first paint via `[data-js]` (an `opacity: 0` cover in the first viewport only becomes the LCP candidate when it fades in after hydration, which risks HOME-11); a scroll listener that reveals at the page bottom (more JS, and it fires on every scroll).
- **Why:** content already on screen never hides, flashes or waits for JS, so LCP is the server-rendered paint. A section at the bottom of a page that can't scroll its top past the trigger line is still revealed once it's fully visible. That case is reachable on tall or zoomed-out viewports, because the footer is short. Hiding below-the-fold content after first paint is invisible to the user. The LCP element on `/` is the eager Latest Project cover, which D-46 keeps visible on load.
- **Known limitation:** on a reload mid-page, the browser may restore scroll after hydration, so a section above the restored position may already have been hidden and then fades in. That is cosmetic.

### D-47 Unknown project slugs 404 through `notFound()`, not `dynamicParams`, Proposed. Superseded by D-54 (runtime render and cache handler)
- **Context:** `dynamicParams` isn't available with `cacheComponents` (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/dynamicParams.md`: "`dynamicParams` is not available when Cache Components is enabled"). So `dynamicParams = false` can't be used on `/projects/[slug]`.
- **Decision:** don't export `dynamicParams`. An unknown slug is rendered on request. The page, `generateMetadata` and `opengraph-image` each call `getProjectBySlug(slug)` first and call `notFound()` on `null`, before `getProjectBody` / `getOtherProjects`, which throw on unknown slugs. `notFound()` runs before streaming starts, so the status is 404. `generateStaticParams` returns one entry per project. Under `ensureStatic = "navigation"` it must return at least one, so a content tree with zero projects fails the build. That is acceptable, because D-09 ships one project.
- **Alternatives:** turning Cache Components off (loses D-40); a `[slug]` sample param that always 404s (hides a broken content tree).
- **Why:** the 404 comes from the same lookup that the page needs anyway, and a broken content tree fails loudly at build time instead of shipping a site with no project pages.
- **Runtime 404s stay off disk:** an unknown-slug 404 is rendered at runtime, and Next's default ISR cache would write each one to disk (about 48 KB per slug, under `.next/server/route-cache/APP_PAGE/…`), so random slugs could fill it. `cacheHandler` in `next.config.ts` points at `src/server/isr-cache-handler.ts`, which extends Next's `FileSystemCache` and skips `set` for any response with status 404 (`isNotFoundCacheEntry`, unit-tested). Everything else goes to the default behaviour. A 404 is then re-rendered on each request, which is cheap because the slug lookup is cached. The image optimizer uses a custom handler only when `images.customCacheHandler` is set, so optimized images keep their default disk cache. The handler is cache plumbing that Next loads, not a request endpoint, so the CLAUDE.md rule about runtime server code still holds. Next's `IncrementalCache.set` also records each response's cache control in `SharedCacheControls.cacheControls`, a process-wide `Map` with no bound, under the same storage key it passes to the handler, just before calling `set`; the handler deletes that key for a 404, so random slugs (a slug can be ~16 KB) can't grow memory either (unit-tested against Next's real `IncrementalCache`). The handler imports `next/dist/server/lib/incremental-cache/file-system-cache.js` and `…/shared-cache-controls.external.js`, internal paths that may move on a Next upgrade. The handler is loaded on the first request that needs the cache; the Docker healthcheck and every E2E run hit it, and DETAIL-01's disk check guards the writes. The handler also skips the regenerated `/_not-found` (revalidate 30 days), so after 30 days without a redeploy each top-level 404 triggers a background re-render that is discarded, while the stale page is still served; accepted. Rejected: `experimental.isrFlushToDisk: false`, which also disables the image optimizer's disk cache (no in-memory fallback, so sharp would run on every `/_next/image` request); a `proxy.ts` slug allowlist (adds runtime server code).

### D-48 next/image serves AVIF first, WebP as fallback, Proposed
- **Context:** on `/projects/portfolio` the mobile Lighthouse LCP (simulated) counts every image requested before the observed LCP: the first gallery image plus the second (eager, as the spec asks) and the two lazy ones, which Chrome fetches anyway because they're within its lazy-load distance on a 412 px viewport. As WebP (Next's default) the page's images (gallery plus the sidebar avatar) were 153 KB, and mobile Performance had a median of 0.94 (LCP 3.0–3.1 s).
- **Decision:** `images: { formats: ["image/avif", "image/webp"] }` in `next.config.ts`. Browsers that accept AVIF get it; the rest get WebP from the same URL (`Vary: Accept`). Quality stays at the default 75.
- **Alternatives:** a lower `quality` for the gallery (WebP 60 saves only ~12 %, and softens text in the screenshots); cropping the source PNGs to the tile's aspect (they are interim images, D-38; done later, see below); making the second gallery image lazy (contradicts the spec).
- **Why:** AVIF is much smaller for these screenshots (the page's images on mobile, avatar included, 153 → 99 KB; the gallery alone ≈ −38 %; cover 31 → 21 KB) with no markup or spec change, and it helps `/` and `/projects` too. Cost: encoding a 750 px AVIF takes ~0.3–0.6 s, once per image and width, before the optimizer's disk cache holds it.
- **Gallery images are cropped to the tile (2026-11-29):** CI then scored `/projects/portfolio` 0.94 on mobile in 3 of 5 runs (LCP ~2.95 s, raw 0.9385; D-49). The tiles show only the top 43:30 of each full-page design (`object-cover object-top`, no lightbox, D-33), so `gallery-1`…`3.png` were cropped to their top 1440 × 1005. That leaves the page looking the same and cuts the mobile gallery from ~93 KB to ~53 KB as served AVIF. A future gallery image should be cropped the same way (project-detail.md).
- **Fallback lever:** if the gate still flakes, lower the AVIF quality for gallery images only (`images.qualities` in `next.config.ts` plus a `quality` prop on the gallery `<Image>`). Next maps quality 75 to sharp's AVIF 47, and 60 saves ~25 KB more at the cost of softer text in the screenshots.

### D-49 Lighthouse CI warms the build and takes the median of 5 runs, Proposed
- **Context:** main's CI failed mobile Performance on `/` (median 0.94) on the same tree whose PR run had passed. Mobile LCP under Lighthouse's simulated throttling flips between two values from run to run, about 1.95 s and about 2.6 s locally (measured on the commits before and after the project-detail branch). It takes the slow value when Next's ~46 ms script-evaluation task starts before the observed LCP paint: the simulation then counts the ~150 KB of framework JS that task depends on as part of LCP. On top of that, the first run of each URL found the image optimizer's cache empty, and encoding the cover as AVIF took ~350 ms (WebP ~140 ms; D-48). That delayed the observed paint, so run 1 nearly always took the slow value, and a median of 3 then failed if either of the other two runs did too.
- **Decision:** `lighthouse/run.ts` starts the server itself, loads every audited URL once in Chromium at Lighthouse's mobile and desktop screen sizes (so the same image widths and the AVIF `Accept` header are requested), then runs Lighthouse CI against the warm server. `numberOfRuns` is 5, asserted on the median run. The CI artifact upload sets `include-hidden-files: true`, because `.lighthouseci/` is a dot-folder that `upload-artifact` skipped, so CI reports were never kept.
- **Alternatives:** re-running failed jobs (hides the flake until the next merge); reverting AVIF (D-48 needs it on `/projects/portfolio`, and the slow value was there before AVIF); devtools or provided throttling (changes what the ≥ 95 gate measures).
- **Why:** the gate should measure the page's steady state. A cold image encode happens once per image and width after each deploy, which is not what a visitor normally gets. Five runs also make the median less sensitive to the timing race. Cost: about 2–3 more minutes of CI, and the gate no longer catches a slow first-request encode (D-48 records that cost).

### D-50 Progressive enhancement through `html[data-js]`, not a post-hydration re-render, Proposed
- **Context:** about.md needs no-JS fallbacks: every skill category stacked under an `h3`, and every experience entry expanded. The skills section sits in the first viewport at 1440 × 900.
- **Decision:** the server renders the JS layout (tablist, first tab selected, entries collapsed). The `js:` Tailwind variant (`html[data-js]`, set by the `<head>` script before first paint) hides inactive tab panels and collapsed experience details, shows the tablist and the chevrons, and turns the category `h3`s into `sr-only`. Without `data-js`, everything is stacked and visible. The HTML React hydrates is the HTML that was painted, so nothing moves on hydration.
- **Alternatives:** render the stacked sections, then switch to tabs in `useEffect` (moves cards inside the first viewport, which costs CLS); `@media (scripting: none)` (Safari < 17 ignores it, so those browsers would show the tabs and every panel at once).
- **Why:** no layout shift, no Lighthouse cost, and the no-JS fallback needs no extra markup. Cost: a browser that runs the `<head>` script but never hydrates (a failed chunk download) shows the first tab and collapsed entries without working controls.

### D-19 Text color lightened from `#828895` to `#858B98`, Proposed
- **Alternatives:** `#848A97` (smallest passing change, 4.57:1 on Gray, too little margin); avoid Text on Gray (hard to guarantee everywhere).
- **Why:** 4.63:1 on Gray and 5.18:1 on Base, visually indistinguishable from the original.

### D-20 New `line-strong` token `#6B6B8A` for input borders, Proposed
- **Alternatives:** reuse Text as the border color (works, but mixes roles); fill-only fields (Gray vs Base is ~1.1:1, fails); underline-style inputs (changes the design).
- **Why:** ≥ 3.09:1 against Base, Background and Gray, while still reading as a subtle outline. Border stays for decorative outlines.

### D-22 Active nav item also gets a Primary icon (deviation), Proposed
- **Why:** the designed active state is Base on Background, 1.08:1, which isn't perceivable. `aria-current="page"` covers screen readers, and the Primary icon covers sighted users.

### D-23 Body line-height 1.5 instead of ~1.2 (deviation), Proposed
- **Why:** readability of long paragraphs (project body, education description), and it keeps text-spacing overrides (WCAG 1.4.12) safe.

### D-25 Experience as an accessible disclosure list; English date format, Proposed
- **Alternatives:** a real `<table>` with expandable rows (awkward semantics and reflow); always-expanded cards.
- **Why:** it matches the designed look at ≥ 768 and reflows to cards on phones. "Sep 2025 – Nov 2025" replaces "1. 9. 2025." for an English site.

### D-31 Copy fixes from the design, Proposed
- "Hi, im David" → "Hi, I'm David"; "Postition" → "Position"; "aseamless" → "a seamless"; removed stray "|"; footer "Built using"
  now names the real stack. All lorem ipsum and ESP32 placeholder content is replaced with real content or the section is hidden.

### D-33 No gallery lightbox in v1, Proposed
- **Alternatives:** native `<dialog>` lightbox with keyboard navigation.
- **Why:** this keeps v1 small. Images are shown at a readable size and link to nothing. Revisit when real screenshots exist (open question).

## Engineering process

### D-41 The shell lands before the pages, Proposed
- **Alternatives:** stub pages for every route (builds other specs early, and a template-looking page could ship); prefetch off permanently (loses instant navigation).
- **Why:** E2E criteria iterate a page registry, and nav links to unbuilt routes use `prefetch={false}`, because a `<Link>` prefetch of a missing
  route logs "Failed to load resource: 404", which fails FOUND-02 and Lighthouse Best Practices (verified 2026-11-29). Each page spec turns
  prefetch on for its own item. Until each page lands, its nav link leads to the 404 page (in dev, the client marks the item current on that 404;
  production keeps the prerendered state). This disappears as the pages land. In-page links to a nav route (e.g. the home hero's buttons) take their prefetch flag from the same nav item via `navPrefetch(href)`, so flipping the nav item is the only per-page step for nav links. In-page links to non-nav routes (e.g. "View Project" → `/projects/<slug>`) use `prefetch={false}` until that route's spec lands.

### D-44 Deployment walking skeleton before the page specs, David
- **Alternatives:** OPS criteria last, as in the original recommended order; deploy to Coolify's `sslip.io` URL first.
- **Why:** every later spec then ships through the real pipeline, and DNS, TLS and Coolify problems surface while the app is small.
  Consequences: the step-0 placeholder home and D-41's nav links to the 404 page are public on `davidkatrinka.com` until the pages land.
  They're honest but sparse, and not indexed (`ALLOW_INDEXING=false`, D-13). The `sslip.io` phase is skipped.
  **SEO-03 lands with the walking skeleton** (`robots.txt` + `noindex` meta), because nothing else would keep the public placeholder
  out of search results. The rest of seo-analytics.md keeps its place in the order. Until SEO-02 lands, the launch build's
  `robots.txt` points at a `/sitemap.xml` that doesn't exist yet; only CI builds with `ALLOW_INDEXING=true` before then.

### D-45 Deploy job: environment-scoped secrets, POST + polling, health and smoke gates, Proposed
- **Alternatives:** repository-level secrets; building the Docker image in `verify` too; Coolify's own healthcheck (needs curl or wget in
  the image); `tailscale serve` HTTPS in front of the Coolify API; a Coolify **Allowed IPs** list.
- **Why:**
  - Secrets live in the GitHub environment `production`, limited to `main`, so no other branch's workflow can read them.
  - The job calls `POST /api/v1/deploy` (the method Coolify's API reference documents), polls `GET /api/v1/deployments/{uuid}` to a
    terminal status, then requires the application status to be healthy (OPS-06). A smoke check then requires the public site to serve
    the commit over valid TLS (OPS-10).
  - The Coolify token has only `deploy` + `read`, is scoped to the portfolio resource, and expires after 1 year.
  - The API is reached over plain HTTP on the VPS's tailnet port 8000. WireGuard already encrypts it, so `tailscale serve` would add a
    moving part for no gain. **Allowed IPs** stays empty: port 8000 is unreachable off the tailnet, and the ACL is the boundary.
  - `verify` doesn't build the Docker image. A failed Coolify build keeps the old container running and turns the deploy job red.
  - Coolify deploys the branch head, not a given commit. So right before the deploy call, the job checks with
    `git ls-remote` that `main` still points at `github.sha`. If not, it skips the deploy and the smoke check, because the newer
    run is queued behind it (workflow concurrency) and deploys `main` after its own `verify`. This keeps D-17's "a red build never
    deploys" except for a seconds-wide race. Pinning Coolify's `git_commit_sha` per deploy would close that race too, but needs
    the token's `write` permission.
  - While polling, network errors, timeouts and 5xx are retried until the deadline (a busy VPS mid-build). Coolify's 4xx answers
    stop the job at once. Every API request times out after 15 s.
  - Confirmed on Coolify 4.7.10 (2026-11-29, first deploy by hand): a finished deployment reports `status: "finished"`, the healthy
    application reports top-level `status: "running:healthy"`, and with the dashboard healthcheck disabled Coolify uses the Dockerfile
    `HEALTHCHECK` and removes the old container only after the new one is healthy. The `www` → apex and `http` → `https` redirects are
    301 with **Redirect type: Permanent** (Coolify's default is Temporary).

### D-17 CI/CD: GitHub Actions verifies; deploy over Tailscale via the Coolify API; Coolify builds, David
- **Alternatives:** Coolify auto-deploy via GitHub webhook (needs a public webhook path into Coolify and deploys even when CI is red);
  build the image in Actions and push it to GHCR for Coolify to pull (deploys exactly the tested build, but adds registry setup).
- **Why:** nothing admin-related is public, and a red build never deploys. Coolify rebuilding is acceptable thanks to the frozen lockfile and pinned Node.

### D-18 Admin stays Tailscale-only permanently, including after the domain is bought, David
- **Why:** the Coolify dashboard is effectively root on the VPS. A domain changes HTTPS for the public site, not the admin exposure.

### D-34 SSH stays public, key-only, with automatic security updates, David
- **Alternatives:** close 22 to the internet with OVH's network firewall or `ufw`, so SSH is Tailscale-only (the original rule, and Claude's lean).
- **Why:** password login is already disabled (verified from outside on 2026-11-28), so brute force is no threat. The remaining risk, a
  pre-authentication OpenSSH bug, is reduced by automatic security updates. Keeping 22 public also gives a way in if Tailscale is down.
  This amends D-18 for SSH only: the Coolify and Umami dashboards stay Tailscale-only.

### D-35 Sidebar status shows the genuine current status, David
- **Alternatives:** "Open for work" as designed (the design predates the HTEC job); "Open to opportunities"; no status line.
- **Why:** the status has to be true, and an employer can see it too. The text and the availability dot are now content
  (`status.text`, `status.availableForWork`), so switching back later is a content change. Current value: "Currently at HTEC", no dot.

### D-36 Production server is the standalone `server.js`, locally too, Proposed
- **Alternatives:** `next start` (warns with `output: "standalone"` and serves differently from the container).
- **Why:** tests and Lighthouse then exercise the same server as the Docker image. `pnpm start` runs `scripts/start.ts`, which copies
  `.next/static` and `public/` into `.next/standalone/` and runs `server.js`.

### D-37 Security headers only in production builds; HSTS follows `ALLOW_INDEXING`, Proposed
- **Alternatives:** a separate `ENABLE_HSTS` variable; headers in dev too.
- **Why:** React Refresh in `next dev` needs `'unsafe-eval'`, which the production CSP rightly forbids. The Domain checklist flips
  `ALLOW_INDEXING=true` and turns on HSTS at the same moment, so one variable avoids a forgotten second switch. Only the exact string `true` enables it.

### D-38 Interim project images are the Figma exports, David
- **Alternatives:** generated "placeholder" title cards (an image that must never ship, and can't be detected in pixels); delaying the content spec until screenshots exist.
- **Why:** they're genuine artifacts of this project (the case study's "design → spec" step), honestly labelled in alt text, so nothing fake is ever on the page. Replace with screenshots after the build.

### D-39 Cloudflare DNS-only (grey cloud) for `davidkatrinka.com`, Proposed
- **Alternatives:** Cloudflare proxy (orange cloud: CDN, DDoS shielding, hides the VPS IP).
- **Why:** proxying puts Cloudflare's IP in the rightmost `X-Forwarded-For` entry, which the rate limiter and Umami proxy rely on
  (they would then need `CF-Connecting-IP` plus a Cloudflare IP allowlist); it can inject scripts and cookies (`__cf_bm`, email
  obfuscation, Insights beacon), which break the no-third-party/no-cookie rules and ANALYTICS-02; and it complicates Let's Encrypt in
  Coolify. A static site on one VPS doesn't need a CDN to reach Lighthouse 95. Revisit if the VPS IP gets attacked.

### D-29 CSP without nonces (`'unsafe-inline'` for scripts), Proposed
- **Alternatives:** a nonce-based CSP via middleware (forces dynamic rendering of every page, losing static prerendering); hash-based CSP (brittle with Next's inline scripts).
- **Why:** keeps all pages static. Risk is low: no user-generated HTML is rendered, and contact input is never echoed as HTML. Revisit if Next supports hashes for static pages.

### D-30 Testing and quality gates (from David's conventions)
- TDD for real logic only (validation, data helpers, rate limiter, formatters). No test-first for presentational components.
- Playwright smoke tests per page, test titles prefixed with the acceptance-criterion ID, with axe checks.
- ESLint with `jsx-a11y`, `id-length`, `id-denylist`. Lighthouse CI at ≥ 95 in all four categories, mobile + desktop, every page.
- `id-length` exception: `src/components/mdx/mdx-elements.tsx` disables it inline around `MDX_ELEMENTS`, because its keys `p` and `a` are the HTML tag names MDX looks components up by and can't be renamed.
