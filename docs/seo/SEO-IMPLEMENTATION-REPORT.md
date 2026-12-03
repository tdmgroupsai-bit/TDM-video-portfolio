# Technical SEO implementation report — tdmgroups.com

**Date:** 3 December 2026
**Scope:** technical SEO only. Design, copy, images, video, animations and behaviour are unchanged.
**Stack verified:** TanStack Start 1.168 + React 19 + Vite 8 + Nitro (Cloudflare Worker target via `@lovable.dev/vite-tanstack-config`); production domain `https://tdmgroups.com` (Cloudflare).
**Tooling:** the `claude-seo` skill (v2.2.4, runtime ready); a crawl of every route on the live site; Lighthouse 12 (mobile and desktop) using the skill's bundled Chromium; the new `npm run test:seo` checks.

## Status at a glance

| Item | Status |
| --- | --- |
| Implementation | Done; committed on branch `release/technical-seo` (not pushed, not merged) |
| Production build | Passing (`npm run build`) |
| TypeScript | Passing (`tsc --noEmit`) |
| ESLint (changed files) | Passing; repo-wide lint has pre-existing failures (see §15) |
| SEO regression checks | **1180 passed, 0 failed** against the production Worker build |
| Visual regression | Live site vs new build screenshots: identical apart from animation frames (§14) |
| Lighthouse SEO category | **100** on every page tested, mobile and desktop |
| Deployment | **Pending**: not merged into `main` (Lovable syncs `main`) |
| Search Console sitemap submission | **Pending, manual**: no Search Console credentials are connected, and the sitemap only exists once deployed |
| **Production readiness** | **Not production-ready yet.** The SEO code is ready to ship, but `http://` duplicates remain until Always Use HTTPS is switched on, and mobile LCP (5–10 s) fails Google's 2.5 s threshold. See [PRODUCTION-RELEASE-CHECKLIST.md](PRODUCTION-RELEASE-CHECKLIST.md). |

---

## 1. Initial baseline (live site, before changes)

Measured on https://tdmgroups.com on 2–3 December 2026.

**Working well already**
- Every page is server-rendered: content, headings and links are in the HTML response.
- Each page had a unique `<title>` and meta description, `<html lang="en">`, one H1 (except `/contact`), and alt text on every `<img>`.
- Unknown URLs return a real 404; robots.txt allowed all crawlers.
- Every page links to every other page through the shared navigation and footer.

**Missing or wrong**

| # | Issue | Severity |
| --- | --- | --- |
| 1 | `/sitemap.xml` returned **404** | Critical |
| 2 | No canonical tags on any page; `http://`, `www.`, `http://www.`, `?utm=…` and `/media-house?tab=…` variants all served 200 duplicates | High |
| 3 | No structured data (JSON-LD) on any page | High |
| 4 | Social cards incomplete: no `og:url`, `og:image`, `og:site_name`, `twitter:title/description/image` (link previews on WhatsApp, LinkedIn, X and Facebook had no image) | High |
| 5 | robots.txt did not declare the sitemap | Medium |
| 6 | `/contact` had no H1 | Medium |
| 7 | Generic or overlapping titles: "About — TDM Groups", "Services — TDM Groups", "Contact — TDM Groups", and `/automation` reused the CRM/AI intent ("CRM, Automation & AI") | Medium |
| 8 | Trailing-slash URLs redirect with a **temporary 307** | Low |
| 9 | Nav logo `<img>` had no intrinsic width/height | Low |
| 10 | No `/llms.txt` | Low |

**Lighthouse baseline (live)**

| Page | Device | Perf | A11y | Best pr. | SEO | LCP | FCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | Mobile | 31 | 96 | 96 | 100 | 8.5 s | 7.5 s | 1,010 ms | 0.114 |
| `/` | Desktop | 58 | 96 | 96 | 100 | 3.2 s | 2.2 s | 220 ms | 0.024 |
| `/about-us` | Mobile | 56 | 92 | 96 | 100 | 6.1 s | 5.3 s | 370 ms | 0 |
| `/about-us` | Desktop | 83 | 92 | 96 | 100 | 1.8 s | 1.6 s | 60 ms | 0 |
| `/ads` | Mobile | 42 | 100 | 96 | 100 | 9.6 s | 6.9 s | 610 ms | 0 |
| `/ads` | Desktop | 68 | 100 | 96 | 100 | 3.0 s | 2.0 s | 100 ms | 0 |
| `/contact` | Mobile | 70 | 100 | 96 | 100 | 4.8 s | 4.6 s | 120 ms | 0 |
| `/contact` | Desktop | 92 | 96 | 96 | 100 | 1.4 s | 1.2 s | 10 ms | 0.048 |

Lighthouse's SEO category was already 100, because it only checks basics (title, description, crawlable links, status codes). The gaps above are outside its checks.

## 2. Issues discovered (performance and infrastructure)

- **Render-blocking CSS** costs about 3 s on mobile: the Google Fonts stylesheet (four families, including variable Archivo and Fraunces) and the app CSS. Google Fonts transfers about 630 KB on the home page.
- **LCP is mostly render delay** (91% on mobile home): the LCP element is hero text, held up by fonts, CSS and about 4.3 s of main-thread JavaScript (`index` 171 KB and `site-shell` 101 KB bundles).
- **CLS 0.114 on mobile home** is caused by web fonts swapping in (`display=swap` with differently sized fallback fonts).
- **Media host:** reels, posters and service films load from `pub-…r2.dev`, Cloudflare's public development URL. It sends **no cache headers** (about 1.2–1.4 MB uncached per page) and is rate-limited by Cloudflare. A comment in `src/components/site/reels.ts` already says to switch it to a custom domain before launch.
- **HTTP is not redirected to HTTPS**, and there is no HSTS header.
- **PageSpeed Insights API** without a key hit the shared rate limit, and CrUX field data needs an API key. All measurements here are Lighthouse lab runs.

## 3. Issues fixed

| # | Fix | Where |
| --- | --- | --- |
| 1 | `/sitemap.xml` server route: 200, `application/xml`, the 12 canonical URLs, generated from the page list | `src/routes/sitemap[.]xml.ts`, `src/lib/seo.ts` |
| 2 | Self-referencing absolute canonical on every page, always `https://tdmgroups.com` (query strings, hosts and previews all consolidate) | `src/lib/seo.ts` |
| 3 | JSON-LD on every page: Organization, WebSite, WebPage / AboutPage / ContactPage / CollectionPage, BreadcrumbList, Service (§9) | `src/lib/seo.ts` |
| 4 | Complete Open Graph and Twitter cards with a 1200×630 PNG of the real TDM Groups logo | `src/lib/seo.ts`, `public/og-image.png` |
| 5 | `Sitemap:` line in robots.txt; existing crawler rules unchanged | `public/robots.txt` |
| 6 | `/contact` headline is now its H1, and its subheadings step to H2, so the page goes h1 → h2. On the home page the same section stays H2/H3. The markup is identical in appearance, since h1, h2 and h3 share one CSS rule and each element keeps its classes | `src/components/site/contact.tsx`, `src/routes/contact.tsx` |
| 7 | Four titles made specific (§7); all descriptions kept word for word | `src/lib/seo.ts` |
| 8 | Trailing slash now **308** (permanent); `www.tdmgroups.com` → **301** to `https://tdmgroups.com` (query kept) | `src/server.ts` |
| 9 | Nav logo has `width`/`height`; the rendered size is unchanged because the CSS sets `h-[46px] w-auto` | `src/components/site/nav.tsx` |
| 10 | `/llms.txt`: factual summary of the company and pages, taken from the site's own copy | `public/llms.txt` |
| 11 | `robots: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1` on indexable pages (allows large image previews in Search and Discover) | `src/lib/seo.ts` |
| 12 | `preconnect` to the media host, which serves reels and posters on every page | `src/routes/__root.tsx` |
| 13 | Automated SEO regression checks (§13) | `scripts/seo-check.mjs`, `package.json` |

**Deliberately not changed**

- **HTTP → HTTPS in app code.** I can't verify how Lovable's proxy reports the visitor's scheme to the Worker; a wrong guess would put the whole site in a redirect loop. This belongs in the Cloudflare/Lovable domain settings (§17).
- **Fonts.** Making the Google Fonts CSS non-blocking, or trimming families, would change the hero's first paint and could break the split-line and dot-matrix animations that measure text. All four families are in use (Fraunces draws the hero headline).
- **Bundles, GSAP, Three.js, Lenis and media.** Untouched, as instructed.

## 4. Files created or changed

**Created**
- `src/lib/seo.ts`: page registry (titles, descriptions, social copy, schema type, breadcrumbs, services); `seoHead()`; JSON-LD builder; `sitemapXml()`.
- `src/routes/sitemap[.]xml.ts`: `/sitemap.xml` server route.
- `public/og-image.png`: 1200×630 social card (the existing `src/assets/tdm-logo.webp`, unaltered, centred on white).
- `public/logo.png`: the same logo re-encoded losslessly as PNG (1600×584) for the Organization `logo`.
- `public/llms.txt`.
- `scripts/seo-check.mjs`: SEO regression checks.
- `docs/seo/SEO-IMPLEMENTATION-REPORT.md` (this file), `docs/seo/SEO-ROUTE-INVENTORY.md`.

**Changed**
- `src/routes/*.tsx` (all 12 pages): `head: () => seoHead("/path")` replaces each inline `head`; components unchanged.
- `src/routes/__root.tsx`: media-host preconnect.
- `src/components/site/contact.tsx`: optional heading level (`titleAs`), default unchanged.
- `src/components/site/nav.tsx`: logo `width`/`height`.
- `src/server.ts`: `www` → apex 301 and trailing-slash 308 (same-host only).
- `public/robots.txt`: `Sitemap:` line.
- `package.json`: `test:seo` script (no new dependencies).
- `src/routeTree.gen.ts`: **regenerated by the TanStack router plugin** during the build to register `/sitemap.xml`; not edited by hand.

## 5. Indexable routes

12 pages: `/`, `/about-us`, `/services`, `/media-house`, `/ads`, `/websites`, `/crm`, `/erp`, `/automation`, `/ai-agents`, `/tdm-mindset`, `/contact`. Details are in [SEO-ROUTE-INVENTORY.md](SEO-ROUTE-INVENTORY.md).

## 6. Excluded routes and reasons

`/sitemap.xml` (a server route, not a page); `/robots.txt`, `/llms.txt` and static assets; `/_serverFn/*` (internal RPC); 404 and 500 responses; query-string and trailing-slash variants (canonicalised or redirected); `www`, `http`, preview and Lovable hosts (canonicalised to production). There are no admin, auth or preview pages in the route tree. The full table is in the route inventory.

## 7. Titles and descriptions

All 12 titles and all 12 descriptions are unique (checked automatically). Descriptions are unchanged. Four titles changed; each uses wording already on the page:

| Page | Before | After |
| --- | --- | --- |
| `/about-us` | About — TDM Groups | About TDM Groups — AI-powered business consulting |
| `/services` | Services — TDM Groups | Marketing, Website, CRM, ERP & AI Services — TDM Groups |
| `/automation` | CRM, Automation & AI — TDM Groups | Workflow Automation for Business — TDM Groups |
| `/contact` | Contact — TDM Groups | Contact TDM Groups — Let’s grow |

The previous wording stays as the social-card title where it was distinct (for example, "CRM, Automation & AI — TDM Groups" is still `/automation`'s `og:title`). All titles are 60 characters or fewer.

Four descriptions are 162–194 characters (`/`, `/about-us`, `/services`, `/ads`), so Google may shorten them in results. They were kept as approved copy; the checks report them as warnings, not failures.

## 8. Canonical verification

Verified on every page of the production build: exactly one `<link rel="canonical">`, absolute, `https://tdmgroups.com` + path (home is `https://tdmgroups.com/`), equal to `og:url` and to the JSON-LD WebPage `url`. `/media-house?tab=real-estate` canonicalises to `/media-house`. No head metadata mentions localhost, `lovable.app`, `lovableproject.com`, `workers.dev`, `pages.dev` or GitHub.

## 9. Structured data

One `@graph` per page, server-rendered in the initial HTML, with stable `@id`s:

- `https://tdmgroups.com/#organization`: **Organization**, with name, URL, description (the home page description), logo `ImageObject` (`/logo.png`, 1600×584), and a ContactPoint carrying the WhatsApp number used across the site (`+917828726107`, `https://wa.me/917828726107`).
- `https://tdmgroups.com/#website`: **WebSite**, published by the Organization.
- `{url}#webpage`: **WebPage**, or **AboutPage** (`/about-us`), **ContactPage** (`/contact`), or **CollectionPage** with an ItemList of the 7 services (`/services`).
- `{url}#breadcrumb`: **BreadcrumbList** on every page except home.
- `{url}#service`: **Service** on the 7 service pages, `provider` → Organization, with `serviceType` taken from each service's on-site tagline.

**Deliberately omitted:** LocalBusiness and address (no address on the site); `sameAs` (no official social profiles in the code); founding date, ratings, reviews, awards and statistics. No FAQ or HowTo markup.

**Validation:** every block parses as JSON, uses `@context: https://schema.org`, has no duplicate `@id`, and uses only active schema.org types and absolute production URLs; checked by `npm run test:seo` on every page. Google's Rich Results Test can only fetch public URLs, so run it after deploying (§16).

## 10. Sitemap

- **URL:** https://tdmgroups.com/sitemap.xml, a server route in the Worker; it works on Cloudflare/Nitro.
- **Response (verified on the production build):** `200`, `Content-Type: application/xml; charset=utf-8`, `Cache-Control: public, max-age=3600`.
- **Contents:** the 12 canonical HTTPS URLs; sitemaps.org namespace; no duplicates, query strings, trailing slashes, redirects or noindex pages.
- **No `<lastmod>`:** there is no reliable per-page modification date (a page's content comes from many components), and a fabricated one is worse than none. `changefreq` and `priority` are omitted because Google ignores them.
- **Stays in sync:** it is generated from `seoPages`, and the checks fail when an HTML route is missing from the sitemap.

## 11. robots.txt

```
User-agent: Googlebot / Bingbot / Twitterbot / facebookexternalhit / *
Allow: /
Sitemap: https://tdmgroups.com/sitemap.xml
```

Existing rules are unchanged, so search, social and AI crawlers keep full access. Nothing is blocked: there are no private sections, and pages that should leave search would use `noindex`, not robots.txt.

## 12. Core Web Vitals

**Baseline:** see §1. These are Lighthouse lab values on the live site; no field (CrUX) data was available without an API key.

**After, measured locally.** These runs are against the production Worker build in workerd on this machine, so they **are not directly comparable** to the live numbers (different host, network path and machine load):

| Page | Device | Perf | A11y | SEO | LCP | FCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | Mobile | 40 | 96 | 100 | 10.4 s | 8.1 s | 650 ms | 0 |
| `/` | Desktop | 61 | 96 | 100 | 2.8 s | 1.5 s | 280 ms | 0.024 |
| `/ads` | Mobile | 52 | 100 | 100 | 9.0 s | 5.7 s | 370 ms | 0 |
| `/ads` | Desktop | 80 | 100 | 100 | 2.1 s | 1.3 s | 110 ms | 0 |
| `/contact` | Mobile | 68 | 100 | 100 | 5.2 s | 4.8 s | 120 ms | 0 |
| `/contact` | Desktop | 93 | 96 | 100 | 1.2 s | 1.1 s | 0 ms | 0.048 |
| `/tdm-mindset` | Mobile | 62 | 100 | 100 | 7.0 s | 4.9 s | 170 ms | 0 |
| `/tdm-mindset` | Desktop | 90 | 100 | 100 | 1.5 s | 1.2 s | 30 ms | 0 |

**Against Google's thresholds:** desktop LCP is under 2.5 s on `/contact`, `/tdm-mindset` and `/ads` (locally), but not on `/`. **Mobile LCP is not met on any page tested.** CLS is under 0.1 except the font-swap case on mobile home (0.114 live; 0 in the local run, as it depends on font timing). INP needs field data and was not measured; TBT, its lab proxy, is high on mobile home.

The changes here (preconnect, logo dimensions) are small and safe; they don't fix mobile LCP. The fixes that would are in §17 and need design sign-off or infrastructure access.

## 13. Automated test results

`npm run test:seo -- <base-url>` (zero dependencies; Node 18+). It reads the route list from `src/routeTree.gen.ts` and checks the live responses of a running build:

- robots.txt: 200, `text/plain`, declares the sitemap, never blocks the site for Googlebot, Bingbot, social crawlers or `*`.
- sitemap.xml: 200, XML content type, well-formed, sitemaps.org namespace, one `<loc>` per `<url>`, no duplicates, production HTTPS host only, no queries, fragments or trailing slashes.
- Every HTML route returns 200 and is either indexable and in the sitemap, or noindex and kept out of it. **A new page without SEO metadata fails.**
- Per page: one non-empty title, one description, unique across pages; one canonical equal to the expected URL; full Open Graph and Twitter set; `og:url` = canonical; `og:image`/`twitter:image` absolute on the production host **and actually served as an image**; exactly one H1; no skipped heading levels; alt on every `<img>`; no dev, preview or repository hostnames in the head.
- JSON-LD: parses, schema.org context, unique `@id`s, Organization/WebSite/WebPage consistent with the page (URL and name = title), breadcrumbs 1..n from home to the page, Service provider = Organization, no rating or review markup, no off-site URLs.
- Internal links all resolve to 200; no orphan pages; unknown URLs return 404; `/about-us/` permanently redirects; the slash redirect never sends visitors to another host; query-string canonical is clean.

**Result on the production Worker build:** `1180 passed, 0 failed, 4 warnings` (the description lengths in §7).
**Earlier version of the suite on the current live site:** `318 passed, 181 failed`, which shows the checks catch the baseline problems.

**Found and fixed during release review:** the first version of the trailing-slash redirect in `src/server.ts` was an open redirect. `https://tdmgroups.com//other.site/` answered `308 Location: //other.site`, which browsers follow to another host. It now collapses leading slashes (`Location: /other.site`, same host), and a regression check covers it. This version was never deployed.

## 14. Production build and visual check

`npm run build` passes and emits the Cloudflare Worker (`.output/server`, `wrangler.json`) and static assets (`.output/public`). The build was run locally in workerd (`wrangler dev -c .output/server/wrangler.json`), Cloudflare's runtime, and every check above ran against it.

**Design preserved:** headless Chromium screenshots of the live site and the new build were compared pixel by pixel. `/contact` on mobile: 0 changed pixels. `/contact` on desktop: 0.23%, all in the floating mascot's animation. Home on desktop: 1.43%, all in animated elements (auto-scrolling service strip, the triangle's moving arrow, a fade-in caption, the WhatsApp button's pulse). Layout, headlines, navigation and logo are identical.

## 15. Pre-existing issues (not SEO; not changed)

- `npm run preview` (`vite preview`) fails: TanStack's preview plugin looks for `dist/server/server.js`, but the Lovable config builds a Nitro Cloudflare Worker into `.output/`. To serve a build locally, use `npx wrangler dev -c .output/server/wrangler.json --local`.
- `npm run lint` reports about 21,000 errors on a Windows checkout: almost all are `Delete ␍` (CRLF from `core.autocrlf=true` against Prettier's LF), plus Prettier quote style in the generated `src/integrations/supabase/*` files. All files changed in this work lint clean.
- Production media on `pub-…r2.dev` (see §2).

## 16. Deployment status

**Not deployed.** The changes are committed on the local branch `release/technical-seo`; nothing is pushed or merged. This project syncs `main` to Lovable, so shipping means merging that branch into `main` (no force-push, no history rewrite) and publishing through the usual Lovable flow, once authorised. The full sequence is in [PRODUCTION-RELEASE-CHECKLIST.md](PRODUCTION-RELEASE-CHECKLIST.md). After it is live:

1. `npm run test:seo -- https://tdmgroups.com` should pass with 0 failures.
2. Check https://tdmgroups.com/sitemap.xml and https://tdmgroups.com/robots.txt in a browser.
3. Run Google's Rich Results Test (https://search.google.com/test/rich-results) on `/`, `/ads` and `/contact`, and the Schema Markup Validator (https://validator.schema.org).
4. Refresh link previews: Facebook Sharing Debugger (https://developers.facebook.com/tools/debug/), LinkedIn Post Inspector (https://www.linkedin.com/post-inspector/).
5. Re-run PageSpeed Insights (https://pagespeed.web.dev/) for live mobile and desktop numbers.

## 17. Search Console status and remaining tasks needing external access

**Search Console submission: pending (manual).** No Search Console API credentials are connected (`claude-seo` reports none configured), and the sitemap does not exist on the live site until this change is deployed. Nothing was submitted.

**Manual submission, after deploying:**
1. Open https://search.google.com/search-console and choose the `tdmgroups.com` property. If there is none, add a **Domain** property for `tdmgroups.com` and verify it with the DNS TXT record in Cloudflare DNS.
2. Go to **Indexing › Sitemaps**, enter `sitemap.xml` (full URL `https://tdmgroups.com/sitemap.xml`) and click **Submit**. The status should read "Success" with 12 discovered pages.
3. Use **URL Inspection** on `https://tdmgroups.com/` and click **Request indexing**; repeat for the most important service pages.
4. Optional: in Bing Webmaster Tools (https://www.bing.com/webmasters), import the site from Search Console or submit the same sitemap.

**Other tasks needing access outside the code:**

| Task | Where | Why |
| --- | --- | --- |
| Turn on **Always Use HTTPS** (and HSTS once stable) | Cloudflare dashboard › SSL/TLS › Edge Certificates, or Lovable domain settings | `http://` URLs still return 200 duplicates |
| Confirm `www.tdmgroups.com` is attached to the same project | Lovable/Cloudflare domains | The new 301 only runs if `www` requests reach the Worker |
| Move media from `pub-…r2.dev` to a custom domain (e.g. `media.tdmgroups.com`) with long cache headers | Cloudflare R2 › bucket › Custom domains; then update `VIDEO_BASE` in `src/components/site/reels.ts` | r2.dev is rate-limited, sends no caching, and is about 1.2–1.4 MB uncached per page |
| Add official social profile URLs | `src/lib/seo.ts` (`sameAs` on the Organization) | None are in the codebase; add only verified profiles |
| Add an address only if the business wants local search | `src/lib/seo.ts` | LocalBusiness needs a real, visible address |
| Mobile LCP and CLS: self-host the four font families with metric-matched fallbacks, and code-split below-the-fold sections | Code change needing visual QA of the hero | Biggest remaining performance gain; changes first paint |
| Google API key for PageSpeed/CrUX field data | `~/.config/claude-seo/google-api.json` | Enables field CWV and INP measurement |
