# GSC validation report — tdmgroups.com

Validation of branch `fix/gsc-indexing-forensics` (based on production `49ad44a`), run 10 December 2026 against a clean production build served by workerd — the same runtime Cloudflare uses.

## Results

| Check | Result |
| --- | --- |
| Clean production build (`.output` and Nitro cache deleted first) | Passed |
| `npx tsc --noEmit` | Exit 0 |
| `npx eslint src/server.ts src/lib/seo.ts scripts/seo-check.mjs` | Exit 0, no findings |
| SEO regression suite against the built Worker | **1,197 passed, 0 failed, 4 warnings** |
| All 12 legitimate routes | 200 — `/`, `/about-us`, `/services`, `/media-house`, `/ads`, `/websites`, `/crm`, `/erp`, `/automation`, `/ai-agents`, `/tdm-mindset`, `/contact` |
| `/sitemap.xml`, `/robots.txt` | 200 |
| Canonicals | Self-referencing, absolute, HTTPS on all 12 |
| Sitemap contents | 12 URLs, all intended, no legacy paths |
| robots.txt | Unchanged; nothing disallowed; sitemap declared |
| Accidental `noindex` on public pages | None — all three sampled pages return `index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1` |
| New 5xx | None — a sweep of real pages, legacy paths, malformed paths and server-function endpoints produced 200, 308, 400, 403 and 404 only |
| Redirect loops | None |
| Open redirects | None — `//seo-check.invalid/` resolves to a same-host path; no off-site `Location` is ever emitted |
| Visual regression | None — home page renders identically to production; the 404 page is the branded "404 — Page not found" screen |

The 4 warnings are the pre-existing meta descriptions over 160 characters on `/`, `/about-us`, `/ads` and `/services`. Copy was deliberately left unchanged.

## Suite coverage added

The suite grew from 1,180 to 1,197 checks. The brief was explicit that the existing 1,180 should not be assumed sufficient for the newly discovered patterns, so the 17 new checks exercise the exact URLs Search Console reported:

**Legacy paths — must return 404 with no `Location` header:**

```
/prize/287045517                                   404  (one hop)
/prize/33056274/                                   404  (one hop, was 308 → 404)
/prize/300520072//                                 404  (one hop, was 308 → 404)
/jp/products/130613577                             404
/jp/products/237936880%20class=                    404
/ajax/productdeliverycalendar/?sku=58521068&offset= 404 (one hop, was 308 → 404)
/hiroshi.php?jp/products/7487213                   404
/wp-login.php                                      404
/category/news/                                    404  (one hop, was 308 → 404)
```

**Legacy query-string URLs — must keep working and stay canonicalised:**

```
/?products/688035      200, canonical → https://tdmgroups.com/
/?sc_e=j_as_cl_ft_n    200, canonical → https://tdmgroups.com/
/?utm_source=newsletter 200, canonical → https://tdmgroups.com/
```

The `utm_source` case is deliberate: it locks in that tracking links keep working, so a future attempt to reject unknown query strings cannot silently break advertising traffic.

**Real pages — must keep their single permanent redirect:**

```
/services/   308 → /services
/contact/    308 → /contact
/about-us/   308 → /about-us   (pre-existing check)
```

## Behaviour change, verified side by side

| Request | Before | After |
| --- | --- | --- |
| `/prize/33056274/` | 308 → `/prize/33056274`, then 404 | **404** on the first request |
| `/wp-admin/` | 308 → `/wp-admin`, then 404 | **404** on the first request |
| `/about-us/` | 308 → `/about-us` | 308 → `/about-us` |
| `//about-us` | 308 → `/about-us` | 308 → `/about-us` |
| `www.tdmgroups.com/services` | 301 → apex | 301 → apex |

An intermediate version of this fix was rejected during testing: simply skipping the redirect let the router answer unknown trailing-slash paths with its own **307**, a temporary redirect — worse than the 308 it replaced. The shipped version rewrites the request internally instead, which is why the 404 now arrives in one hop.

## Not yet validated — and why

* **Production.** Everything above was validated against the built Worker locally. Nothing in this branch has been deployed, merged or pushed. Production still runs `49ad44a` and is unchanged.
* **`npm run test:seo -- https://tdmgroups.com`** currently exercises the *deployed* code, so the nine one-hop legacy checks would fail against production until this branch is released. That is expected, and it is the check to re-run after deployment.
* **Search Console revalidation** (Phase 8) cannot start until the fixes are live. The sequence afterwards: inspect `/contact` and a sample of legacy URLs with URL Inspection, confirm Googlebot gets 200 and 404 respectively, then request validation for Soft 404 and Page with redirect only. Do not request validation for "Not found (404)" — those URLs are correctly 404 and there is nothing to validate.
* **The 5xx cause remains open.** No server error is reproducible, but confirming what happened between 5 and 8 December needs Cloudflare observability, which is not reachable from here.

## Standing issues, not resolved by this branch

1. **HTTP duplicate pages** — `http://tdmgroups.com/` still returns 200. Needs "Always Use HTTPS" at Cloudflare.
2. **Mobile LCP of roughly 5–10s.**
3. **R2 media on the uncached `r2.dev` host.**
4. **Search Console** — sitemap is submitted and read successfully; indexing verification is ongoing and will take weeks to months to reflect these changes.

Google will not clear 1.5M remembered URLs quickly. A falling count is not by itself evidence that anything was fixed, and a count that stays high is not by itself evidence that anything is broken.
