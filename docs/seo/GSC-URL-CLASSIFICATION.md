# GSC URL classification — tdmgroups.com

Every pattern below was read from the Examples table of the relevant Search Console report on 10 December 2026, then requested against production and checked against the repository. No pattern was classified from its appearance alone.

## Totals being explained

| Reason | URLs | Source |
| --- | ---: | --- |
| Not found (404) | 1,243,263 | Website |
| Crawled – currently not indexed | 194,046 | Google systems |
| Alternate page with proper canonical tag | 109,025 | Website |
| Page with redirect | 10,593 | Website |
| Duplicate, Google chose different canonical than user | 6,440 | Google systems |
| Blocked due to access forbidden (403) | 6,251 | Website |
| Server error (5xx) | 5,860 | Website |
| Soft 404 | 719 | Website |
| Duplicate without user-selected canonical | 49 | Website |
| Blocked due to other 4xx issue | 7 | Website |
| Excluded by 'noindex' tag | 6 | Website |
| Redirect error | 5 | Website |
| **Not indexed, total** | **1,576,264** | |
| Indexed | 1,519 | |

Against 12 real pages.

## Classification

| URL pattern | Verified example | Actual cause | Correct response | Required action |
| --- | --- | --- | --- | --- |
| `/prize/<numeric id>` | `/prize/287045517` | Not a route in this application, absent from the repository and the sitemap. Part of a prize-draw / e-commerce URL family this site has never served. | 404 | None — already correct |
| `/prize/<id>/` and `/prize/<id>//` | `/prize/33056274/`, `/prize/300520072//` | Same family, with trailing slashes. The old trailing-slash rule redirected first, so Google needed two requests to reach the 404. | 404, in one request | **Fixed** — `src/server.ts` now rewrites instead of redirecting |
| `/jp/products/<numeric id>` | `/jp/products/130613577` | Same family, Japanese-locale product paths. Not in this application. | 404 | None |
| `/jp/products/<id> class=` | `/jp/products/237936880 class=` | The same paths with ` class=` appended — Google parsing a malformed `href` out of unclosed HTML on whatever page links them. The links are not on this site. | 404 | None |
| `/ajax/productdeliverycalendar/?sku=<id>&offset=` | `/ajax/productdeliverycalendar/?sku=58521068&offset=` | A delivery-calendar AJAX endpoint of that same former application. | 404 | None |
| `hiroshi.php?jp/products/<id>` | `/hiroshi.php?jp/products/7487213` | A PHP entry point of the former application. This project has no PHP. Recorded as 403 when last crawled, 17–18 October 2026; returns 404 today. | 404 | None — verify at revalidation |
| `/?products/<id>`, `/?sc_e=…` | `/?products/688035`, `/?sc_e=j_as_cl_ft_n` | Legacy URLs whose path is `/` and whose identity was in the query string. They reach the real home page, which returns 200 and a canonical to `https://tdmgroups.com/`. | 200 + canonical | None — this is what canonicals are for. Query strings cannot be rejected without breaking `utm_`/`gclid` links |
| `http://tdmgroups.com/` | `http://tdmgroups.com/` | HTTP is served directly instead of redirecting to HTTPS. Confirmed in GSC under "Alternate page with proper canonical tag". | 301 → `https://` | **Open** — needs "Always Use HTTPS" at Cloudflare; not fixable in application code |
| `/media-house?tab=…&kind=…` | `/media-house?tab=architecture` | This site's own reel filters. Returns 200 and canonicalises to `/media-house`. | 200 + canonical | None — intended |
| `/contact` | `/contact` | **This site's own page.** Filed as Soft 404 when last crawled on 20 October 2026, before the SEO release, when it had no `<h1>`. It now returns 200 with one `<h1>`, canonical and JSON-LD. | 200 | **Already fixed** by `49ad44a`; needs Search Console revalidation |
| `/_serverFn/*` | `/_serverFn/test` | Internal server-function RPC, POST-only, protected by CSRF middleware. A GET gets 403. | 403 | None — it is not a page and must stay protected |
| Common CMS paths | `/wp-login.php`, `/index.php`, `/feed`, `/category/news`, `/tag/seo`, `/blog`, `/shop` | Probed deliberately; all 404. No WordPress or other CMS is or was served by this application. | 404 | None |

## Category assignment

* **Genuine current website pages** — the 12 sitemap URLs, plus `/media-house?tab=…` variants. All correct.
* **Legitimately deleted pages of *this* site** — none. No page this project ever published has been removed.
* **Historical URLs (not this project's)** — `/prize/*`, `/jp/products/*`, `/ajax/productdeliverycalendar/*`, `hiroshi.php*`, `/?products/*`, `/?sc_e=*`. This is the overwhelming majority of the 1.57M.
* **Spam or malicious URLs** — none found *in the current application*. `hiroshi.php` is the kind of filename used by injected doorway or proxy scripts, but it is not present in this repository and returns 404; whether it was a compromise or simply the former site's own code cannot be determined from here.
* **Duplicate URL variants** — `http://` (open), `www.` (fixed, 301), trailing slash (fixed), query-string variants (canonicalised).
* **Invalid generated URLs** — the ` class=` variants, produced by Google's parser from malformed markup off-site.
* **Genuine server failures** — see [GSC-ROOT-CAUSE-REPORT.md](GSC-ROOT-CAUSE-REPORT.md); not reproducible now.
* **Access-control problems** — none affecting public pages. Googlebot gets 200 on every real page.
* **External backlink discoveries** — likely how much of the legacy set stays alive in Google's queue, but not directly verifiable from here.
* **Unknown — insufficient evidence** — the precise origin of the legacy URL family (former owner of the domain, a prior site on it, or a compromise), and the exact trigger of the 5xx window. Both are stated as open questions rather than assumed.
