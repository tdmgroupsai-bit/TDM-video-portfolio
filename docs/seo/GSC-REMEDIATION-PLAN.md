# GSC remediation plan — tdmgroups.com

Prioritised from the evidence in [GSC-ROOT-CAUSE-REPORT.md](GSC-ROOT-CAUSE-REPORT.md). Branch `fix/gsc-indexing-forensics`, based on production commit `49ad44a`.

## Separation of concerns

**Confirmed defects in this codebase:** one — unknown paths were redirected before being refused. Fixed below.

**Already fixed, awaiting revalidation:** one — `/contact` was a Soft 404 before the release of `49ad44a`.

**Not a code problem:** the HTTP duplicate (a Cloudflare setting) and the 1.5M historical URLs (Google's backlog for URL families this site never served).

## Implemented in this branch — low risk, evidence-backed

### 1. Unknown paths answer 404 on the first request

**Files:** [src/server.ts](../../src/server.ts), [src/lib/seo.ts](../../src/lib/seo.ts)

`src/lib/seo.ts` now exports `indexablePaths`, derived from the existing `seoPages` registry, so there is still one source of truth for what a real page is.

`src/server.ts` keeps the permanent redirect for real pages only:

| Request | Before | After |
| --- | --- | --- |
| `/about-us/`, `/services/`, `/contact/` | 308 → `/about-us` | 308 → `/about-us` (unchanged) |
| `/prize/33056274/` | 308 → then 404 | **404**, one request |
| `/prize/300520072//` | 308 → then 404 | **404**, one request |
| `/category/news/`, `/wp-admin/` | 308 → then 404 | **404**, one request |
| `//about-us` | 308 → `/about-us` | 308 → `/about-us` (unchanged; must not serve a 200 duplicate) |
| `//seo-check.invalid/` | 308 to a same-host path | 308 to a same-host path (no off-site redirect) |
| `www.tdmgroups.com/*` | 301 → apex | 301 → apex (unchanged) |

Unknown paths are **rewritten internally**, not redirected, so nothing new is sent to the browser and no new redirect target can be influenced from outside. The 404 is still the branded "Page not found" page.

Why this matters beyond tidiness: it halves the requests Google must make to clear the trailing-slash half of a million-URL backlog, which is the one lever available against a repeat of the 5–8 December error window.

### 2. Targeted regression tests

**File:** [scripts/seo-check.mjs](../../scripts/seo-check.mjs)

17 new checks covering the exact patterns Search Console reported, so a regression here fails the build rather than resurfacing months later in GSC:

* nine legacy paths — `/prize/287045517`, `/prize/33056274/`, `/prize/300520072//`, `/jp/products/130613577`, `/jp/products/237936880%20class=`, `/ajax/productdeliverycalendar/?sku=…`, `/hiroshi.php?jp/products/…`, `/wp-login.php`, `/category/news/` — each must return 404 with no `Location` header;
* three legacy query-string URLs — `/?products/688035`, `/?sc_e=…`, `/?utm_source=…` — must still return 200 and canonicalise to `https://tdmgroups.com/`, which also guards tracking links against a future over-correction;
* `/services/` and `/contact/` must keep their one-hop permanent redirect.

## Requires your decision

### 3. Switch on "Always Use HTTPS" at Cloudflare — recommended

The only unresolved duplicate-content issue, and confirmed by Search Console. SSL/TLS → Edge Certificates → Always Use HTTPS. Not something to change from here without approval, and not expressible in application code, because the Worker is only reached after Cloudflare has already answered the HTTP request.

### 4. Check Cloudflare observability for 5–8 December — recommended

Workers invocations, error rate and any limit events across that window. This is the only way to settle whether the 5,860 server errors were a capacity ceiling hit during the crawl surge or something else. Until it is checked, that cause stays open.

### 5. Return 410 Gone for the legacy families — optional, not recommended yet

`/prize/*`, `/jp/products/*`, `/ajax/productdeliverycalendar/*` and `hiroshi.php*` could return 410 instead of 404. Google treats 410 as slightly more final and may drop the URLs marginally sooner.

Against it: it means hard-coding another application's URL patterns into this Worker permanently; the gain over 404 is small and not guaranteed; and it risks a real future route (`/prize/…` for a campaign, say) silently returning 410. The brief's own rule — never act on a URL's appearance alone — argues for leaving it. **Recommendation: do not do this** unless the backlog is still dominating the report in two to three months.

## Explicitly rejected

| Tempting action | Why it is wrong |
| --- | --- |
| `Disallow: /prize/` etc. in robots.txt | Google could no longer see the 404s, so the URLs would linger in the index longer, not drop out. Also contrary to the brief. |
| Redirect all 404s to the home page | No equivalent content exists. Google treats mass redirects to `/` as soft 404s and it devalues the destination. |
| `noindex` on anything public | All 12 pages must stay indexable. |
| Blocking Googlebot or rate-limiting crawlers | Would stop the backlog being cleared and would harm the real pages. |
| Anything aimed at the GSC number itself | The count is a backlog being worked through, not a health metric. |

## Expected outcome

* "Page with redirect" (10,593) should fall as the trailing-slash variants are recrawled and answer 404 directly.
* "Not found (404)" will stay very large for weeks to months and should then decline. **It will not drop quickly, and that is normal.**
* Soft 404 should lose `/contact` at its next crawl.
* "Alternate page with proper canonical tag" should lose `http://tdmgroups.com/` once Always Use HTTPS is on; the legacy query-string URLs in it are being handled correctly and need no change.
* The 12 real pages are unaffected throughout.

Success is that every URL returns the correct status and the real pages stay indexable — not that the number falls.
