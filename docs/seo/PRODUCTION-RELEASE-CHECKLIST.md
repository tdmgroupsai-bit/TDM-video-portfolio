# Production release checklist — technical SEO (tdmgroups.com)

**Branch:** `release/technical-seo` (local; not pushed, not merged)
**Prepared:** 3 December 2026
**Related:** [SEO-IMPLEMENTATION-REPORT.md](SEO-IMPLEMENTATION-REPORT.md) · [SEO-ROUTE-INVENTORY.md](SEO-ROUTE-INVENTORY.md)

## Readiness verdict

**The site is not production-ready yet.** The SEO code on this branch is verified and safe to ship, but two problems remain outside it:

| Blocker | Status | Fixed by |
| --- | --- | --- |
| `http://` (and `http://www.`) pages return 200 duplicates | Open | §3 (Cloudflare setting), verified with §4 |
| Mobile LCP is 5–10 s (Google's "good" threshold is ≤ 2.5 s) | Open | §7 plan, helped by §8 |

Shipping this branch first is still worthwhile: it adds the sitemap, canonicals (which already tell Google the `https://` URL is the preferred one), structured data and redirects, without changing the design. Don't call the site production-ready until both blockers are closed and verified.

---

## 1. Pre-merge verification (done on the branch)

- [x] Diff reviewed: only SEO files changed (28 files; list in the commit).
- [x] No secrets, no `.env` / build config / lockfile changes; `src/routeTree.gen.ts` changed only by the router plugin (adds `/sitemap.xml`).
- [x] `tsc --noEmit` passes.
- [x] `npm run build` passes (Cloudflare Worker output).
- [x] `npm run test:seo` against the built Worker in workerd: **1180 passed, 0 failed**.
- [x] Screenshot comparison live vs build: no design change (only animation frames differ).
- [x] Open redirect found in review and fixed (`//other.site/` now stays on the same host), with a regression check.

## 2. Merge and deploy (only with explicit authorisation)

The project is connected to Lovable: whatever lands on `main` syncs to the Lovable editor.

1. Push the branch: `git push -u origin release/technical-seo`. This doesn't touch `main` or Lovable.
2. Open a pull request into `main` and review it on GitHub.
3. Merge with a normal merge commit or squash; **never force-push and never rewrite `main`**.
4. Check that the Lovable editor shows the change and the preview builds.
5. Publish from Lovable (the usual publish/update flow).
6. **Rollback if needed:** `git revert -m 1 <merge-commit>` and push (no history rewrite), or restore the previous version in Lovable's history.

## 3. Cloudflare: Always Use HTTPS

Fixes the `http://` duplicates. App code can't do this safely, because it can't reliably see the visitor's scheme behind Lovable's proxy.

1. Find out where the `tdmgroups.com` DNS zone lives:
   - **Your Cloudflare account:** Dashboard › `tdmgroups.com` › **SSL/TLS › Edge Certificates** › **Always Use HTTPS: On**. Check **SSL/TLS › Overview** is **Full (strict)**, not Flexible.
   - **Managed by Lovable** (custom domain added in Lovable, zone not in your account): use Lovable's domain settings, or ask Lovable support to enforce HTTPS for `tdmgroups.com` and `www.tdmgroups.com`.
2. Once HTTPS has been stable for a week, enable **HSTS** (Edge Certificates › HTTP Strict Transport Security). Start with `max-age` of 1 day, raise it to 6 months, then 12. Turn on `includeSubDomains` only if every subdomain serves HTTPS. Don't enable preload until the long max-age has run without problems.
3. Verify with §4.

## 4. Redirect verification (after deploy and §3)

Run these from any terminal; each should match the expected line.

| Check | Command | Expected |
| --- | --- | --- |
| HTTP → HTTPS | `curl -sI http://tdmgroups.com/about-us` | `301` (or `308`), `Location: https://tdmgroups.com/about-us` |
| HTTP www → HTTPS apex | `curl -sIL http://www.tdmgroups.com/ads -o /dev/null -w "%{url_effective} %{num_redirects}\n"` | ends at `https://tdmgroups.com/ads`; 1–2 hops |
| www → non-www | `curl -sI "https://www.tdmgroups.com/ads?x=1"` | `301`, `Location: https://tdmgroups.com/ads?x=1` |
| Trailing slash | `curl -sI https://tdmgroups.com/about-us/` | `308`, `Location: /about-us` |
| No open redirect | `curl -sI "https://tdmgroups.com//example.com/"` | `308`, `Location: /example.com` (never `//example.com`) |
| Unknown page | `curl -sI https://tdmgroups.com/does-not-exist` | `404` |
| HSTS (once enabled) | `curl -sI https://tdmgroups.com/ \| grep -i strict-transport` | header present |

**If `www` still returns 200:** `www` requests aren't reaching the Worker. In your Cloudflare zone, add **Rules › Redirect Rules › Single Redirect**: when hostname equals `www.tdmgroups.com`, dynamic redirect to `concat("https://tdmgroups.com", http.request.uri.path)`, status **301**, preserve query string. Or make `tdmgroups.com` the primary domain in Lovable with `www` redirecting to it.

**HTTP www in one hop (optional):** two hops (`http://www` → `https://www` → `https://`) are acceptable to Google. If you add the Single Redirect above, check with the HTTP www command whether it now takes one hop.

## 5. Sitemap and robots accessibility (after deploy)

- [ ] `curl -sI https://tdmgroups.com/sitemap.xml` → `200`, `Content-Type: application/xml; charset=utf-8`.
- [ ] `curl -s https://tdmgroups.com/sitemap.xml` lists exactly 12 `https://tdmgroups.com/…` URLs.
- [ ] `curl -s https://tdmgroups.com/robots.txt` ends with `Sitemap: https://tdmgroups.com/sitemap.xml`.
- [ ] `npm run test:seo -- https://tdmgroups.com` → **0 failed** (4 description-length warnings are expected).
- [ ] Rich Results Test (https://search.google.com/test/rich-results) on `/`, `/ads`, `/contact`: no errors (Organization, BreadcrumbList detected).
- [ ] Schema Markup Validator (https://validator.schema.org) on `/services`: no errors.
- [ ] Social previews: Facebook Sharing Debugger (https://developers.facebook.com/tools/debug/) › Scrape Again on `/`; LinkedIn Post Inspector (https://www.linkedin.com/post-inspector/). The TDM Groups logo card should appear.

## 6. Google Search Console sitemap submission (after §5)

No Search Console API access is connected, so this is manual.

1. Open https://search.google.com/search-console.
2. Choose the `tdmgroups.com` property. If there isn't one, **Add property › Domain › `tdmgroups.com`** and verify with the DNS TXT record (add it in Cloudflare DNS, or Lovable's DNS if it manages the zone).
3. **Indexing › Sitemaps** › enter `sitemap.xml` › **Submit**. Status should become **Success** with **12** discovered pages.
4. **URL Inspection** › `https://tdmgroups.com/` › **Request indexing**. Repeat for `/services`, `/ads`, `/websites`, `/crm`, `/media-house`.
5. After 3–7 days, check **Indexing › Pages**: the 12 URLs should move to Indexed. "Duplicate, Google chose different canonical" should not appear for them; if it does for `http://` or `www` URLs, §3 and §4 aren't done.
6. Optional: Bing Webmaster Tools (https://www.bing.com/webmasters) › import from Search Console.

## 7. Mobile LCP optimisation plan

**Baseline (live, Lighthouse mobile):** LCP 8.5 s on `/`, 9.6 s on `/ads`, 6.1 s on `/about-us`, 4.8 s on `/contact`. On the home page, **91% of LCP is render delay**: the LCP element is hero text that waits on render-blocking CSS, web fonts and about 4.3 s of main-thread JavaScript. TTFB is fine (≈ 0.1–0.2 s).

Work in this order. Every step needs a visual check against the current site, because the hero and its animations are approved as they are.

| # | Change | Expected effect | Risk / QA |
| --- | --- | --- | --- |
| 1 | **Self-host the four font families** (Archivo, Inter Tight, JetBrains Mono, Fraunces) as Latin-subset WOFF2 in `public/fonts`, with `@font-face` in `src/styles.css`; drop the Google Fonts stylesheet; preload only the faces used in the first screen | Removes the ~0.9 s render-blocking third-party CSS and two connections; FCP and LCP both drop | Variable axes (Archivo `wdth`, Fraunces `opsz`/`SOFT`) must be kept, or the hero changes. Compare screenshots |
| 2 | **Metric-matched fallback fonts** (`size-adjust`, `ascent-override`, `descent-override`) for each family | Removes the font-swap layout shift (CLS 0.114 on mobile home) | Only affects the brief fallback paint |
| 3 | **Lazy-load below-the-fold sections** on the home page (How we work, Formats ring, Expertise, Testimonials) with `React.lazy` and an intersection trigger; start the hero shader after first paint | Cuts main-thread work before LCP (TBT 1,010 ms on mobile) | GSAP ScrollTrigger pins need a `refresh()` after each section mounts; test scroll and pinning end to end |
| 4 | **Audit the client bundle** (`index` 171 KB, `site-shell` 101 KB): confirm `@supabase/supabase-js`, Radix and Recharts aren't shipped to pages that don't use them | Less JS to parse on every page | Build analysis only, then targeted dynamic imports |
| 5 | **Media delivery** (§8): custom domain, long caching, smaller posters (WebP/AVIF, sized for mobile) | Less bandwidth contention during load; repeat visits much faster | Same files and look; only where they're served from |

**Acceptance criteria**
- Lab (PageSpeed Insights, mobile): LCP ≤ 2.5 s on `/`, `/ads` and `/contact`, CLS ≤ 0.1, TBT under 300 ms.
- Field (Search Console › Core Web Vitals, or CrUX after about 28 days of traffic): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile.
- Screenshots of the current site and the change match apart from animation frames.

Measure before and after each step on the deployed site (https://pagespeed.web.dev/), not only locally.

## 8. Cloudflare R2 custom media domain and caching

**Today:** every reel, poster and service film loads from `https://pub-4a4a71388ba343228db895feb4113376.r2.dev`, Cloudflare's public development URL. It is rate-limited, sends **no cache headers** (Lighthouse: about 1.2–1.4 MB uncached per page) and isn't meant for production. All site URLs come from one constant: `VIDEO_BASE` in `src/components/site/reels.ts`. The preconnect hint in `src/routes/__root.tsx` reads the same constant, so it follows automatically.

**Requirements**
1. **Custom domain** on the bucket: Cloudflare dashboard › **R2** › the bucket › **Settings › Custom Domains › Connect domain**, for example `media.tdmgroups.com`. The `tdmgroups.com` zone must be in the same Cloudflare account; if Lovable manages the zone, use a domain you control in your own account.
2. **Caching:** add a **Cache Rule** for hostname `media.tdmgroups.com`: eligible for cache, Edge TTL 30 days, Browser TTL 7 days. Or set `Cache-Control` metadata on the objects: `public, max-age=604800`.
   - File names aren't versioned (a reel replaced under the same name keeps its URL), so don't use `immutable` or a one-year browser TTL. **Purge the URL** in Cloudflare (Caching › Configuration › Custom Purge) whenever a file is replaced, or give replacements new file names.
3. **Video playback:** range requests (needed for `<video>` seeking) work on R2 custom domains; check one `.mp4` with `curl -sI -H "Range: bytes=0-1023" https://media.tdmgroups.com/service-section/ads.mp4` → `206`.
4. **CORS:** not needed. No site code loads media with `crossOrigin`, so plain `<img>` and `<video>` requests work cross-domain.
5. **Switch the site over:** change `VIDEO_BASE` to `https://media.tdmgroups.com`, rebuild, run `npm run test:seo`, and spot-check the home reels, `/media-house` tabs and service films.
6. **Retire `r2.dev`:** once the new domain has served traffic for a few days, turn off **Public Development URL** access on the bucket.
7. **Optional, for LCP:** serve posters as WebP/AVIF at mobile sizes (Cloudflare Image Transformations on the media domain, or pre-encoded copies). The largest posters are 120–290 KB JPEGs.

**Verify:** `curl -sI https://media.tdmgroups.com/real-estate/alpine.jpg` → `200` with `cf-cache-status: HIT` on the second request and a `cache-control` max-age.

## 9. Sign-off

| Step | Owner | Done |
| --- | --- | --- |
| Merge authorised and branch merged to `main` | | ☐ |
| Published from Lovable | | ☐ |
| §3 Always Use HTTPS on | | ☐ |
| §4 all redirect checks pass | | ☐ |
| §5 sitemap, robots, `test:seo`, rich results pass on live | | ☐ |
| §6 sitemap submitted, status Success | | ☐ |
| §8 media on custom domain with caching | | ☐ |
| §7 mobile LCP ≤ 2.5 s (lab), then field | | ☐ |
| **Production-ready** (all of the above) | | ☐ |
