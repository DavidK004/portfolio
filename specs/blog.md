# Blog (`/blog`) — DRAFT

> **Status: DRAFT, not final, not scheduled.** These are notes so the ideas aren't lost. They are not
> requirements. The blog is still a v1 non-goal (overview.md → Non-goals), and this file isn't in the
> recommended spec order. Nothing here gets built until the draft is turned into a real spec:
> decisions recorded in `decisions.md`, open questions answered, and acceptance criteria written.
>
> Collected from conversations with David on 2026-12-01.

## Intent

About one post a week, written in the repo and published by deploy. It comes after v1, once
contact.md, not-found.md, seo-analytics.md and launch are done.

## Leaning towards (not decided)

### Content model

- **File-based, in this repo, with no REST backend or CMS.** This is the same reasoning as D-07: content
  stays behind `src/lib/content`, so a database could replace it later without touching the pages.
- **Posts are plain `.md` by default.** MDX is strict about `<` and `{` in prose, which gets annoying for a
  writing habit. A post can opt into `.mdx` when it needs a component.
- **Reuse what the projects pipeline already has:**
  - `MDX_ELEMENTS` for typography
  - the Zod frontmatter validation
  - `renderOgImage` for per-post OG images
  - the D-47 handling, so unknown slugs return 404
- **Possible frontmatter:** `title`, `summary`, `publishedOn` (date), `draft` (boolean), maybe `tags`.

### Writing comfort

- A `pnpm new:post` script that scaffolds a file with the frontmatter filled in.
- Fix the known dev-server annoyance: a new content file needs a restart today (the loader memo, see the
  content plan carry-overs).
- Maybe a CI fast path for content-only PRs, so a typo fix doesn't wait for the full pipeline.
  Lighthouse and E2E still have to cover the post pages, so this needs thought.

### Publishing

**Start with: publish by merging.** A post goes live when its PR is merged to `main`. That's one click a
week, with no cron and no publish dates to get wrong. The normal deploy runs, and the RSS feed and Telegram
announcement follow from it.

**Later, only if writing ahead becomes a habit: a scheduled check, not a blind daily rebuild.**

- **Why not rebuild daily:** a daily rebuild would redeploy an identical site six days out of seven:
  - About 20–25 min of Actions for `verify` each time (free on a public repo; roughly 700 of the
    2,000 free monthly minutes on a private one).
  - A Docker build on the VPS.
  - A container swap.
- **The midnight job checks, then deploys only if needed:**
  - A scheduled workflow runs a few-second script: "is any post's `publishedOn` today, and not live yet?"
  - Only then does it trigger the Coolify deploy.
  - It can skip `verify`, because `main`'s code hasn't changed. It only has to confirm that `main`'s last
    `verify` run was green.
- **Timing details:**
  - GitHub cron is UTC and ignores daylight saving. Midnight in Belgrade is `22:00` UTC in summer (CEST)
    and `23:00` UTC in winter (CET). Either accept a one-hour shift or schedule both and skip the wrong one.
  - Don't schedule on `:00`. Scheduled runs at the top of the hour are often delayed and occasionally
    dropped; use something like `17 22 * * *`.
  - GitHub disables scheduled workflows after 60 days with no repo activity. Re-enable in the Actions tab
    after a long break.
- **"Is it published yet?"** must be computed in `Europe/Belgrade` by both the scheduled check and the build
  (pages, feed, sitemap). Otherwise a post can show up a day early or late, or appear in the feed on a
  different day than on the site.
- **ISR / time-based revalidation is not the way.** It breaks the "every route is fully static" rule
  (`ensureStatic = "navigation"`) and adds caching complexity on top of D-40 and D-47.

### What a deploy costs visitors

Coolify builds the new image while the old container serves. It swaps only after the new container's
Dockerfile `HEALTHCHECK` reports healthy, so downtime should be close to zero. That isn't measured yet:
run a `curl` loop against `/` during a deploy and look for non-200s or gaps.

The real costs fall on visitors who have the site open across the swap:

- **Contact form:** a page loaded before the deploy calls the old build's Server Action. The visitor gets
  the "couldn't be sent" alert with the `mailto:` link until they reload. Next has version-skew settings
  that may help; this is unverified for Next 16.
- **Navigation:** client navigation from an old tab may request chunks the new build doesn't have, so
  Next falls back to a full page load.
- **Rate limiter:** the in-memory contact rate limiter resets (D-05; harmless).

A midnight deploy makes all of these rare. Deploying only when a post is due makes them rarer still.

### RSS feed

- **Format:** RSS 2.0 at `/feed.xml` (Atom would work equally well; pick one), with
  `<link rel="alternate" type="application/rss+xml">` in `<head>`.
- **Content:** summary plus a link to the post, probably, so readers come to the site. The full body in
  the feed is the alternative.
- **Correctness:**
  - Only published posts: no drafts, nothing dated in the future (computed in `Europe/Belgrade`).
  - A stable `guid`, which is the post URL, so a post never shows up as new twice.
  - Absolute URLs from `SITE_URL`.
  - RFC 822 dates.
  - XML-escaped titles and summaries.
- **Rendering:** a static route handler built at deploy time, like the sitemap. No runtime server code.
- **Tests:** a unit test for escaping and draft/future filtering; E2E that `/feed.xml` is valid XML
  listing exactly the published posts.

### Telegram channel announcer

- A step in the GitHub deploy job, after the OPS-10 smoke check.
- It diffs the live feed before and after the deploy, then calls `sendMessage` on the channel for each new
  post. Because the feed is the source of truth, drafts, scheduled posts and re-runs never cause a duplicate.
- Secrets go in the GitHub `production` environment: a bot token and the channel ID, probably a separate
  bot from the contact form's.
  - Unlike the contact form's `TELEGRAM_*`, which live only in Coolify, these run in the deploy job.
- Candidate criterion: "a newly published post is announced exactly once, after the deploy is live".

## Open questions

- Full post in the feed, or summary plus link?
- `.md` only, or `.md` with optional `.mdx`?
- Tags or categories? A tag page?
- Pagination on `/blog` (and when: 10 posts, 20)?
- Does "Blog" become a fifth nav item? That changes SHELL-03, the drawer and the sidebar layout.
- Per-post OG images: same template as projects, or a blog variant?
- Reading time, "updated on" dates, a table of contents?
- Posts in the sitemap (yes, probably) and Umami events per post?
- Comments: no (an overview.md non-goal), unless that changes.

## Related, not part of this spec

- A React + .NET full-stack learning project lives in a **separate repo**, not this site. Later it gets a
  project page here, and it can be hosted on the same Coolify VPS. The portfolio could read from its API
  later through `src/lib/content`, with on-demand revalidation.
