# GSC root cause report — tdmgroups.com

Investigated 10 December 2026 against production commit `49ad44a`.

## The short version

Search Console reports 1,576,264 non-indexed URLs for a site with 12 pages. **The vast majority were never pages of this website.** They belong to a different, much larger application that the domain name is associated with in Google's index — a Japanese-language e-commerce or prize-draw site whose URL families are `/prize/<id>`, `/jp/products/<id>`, `/ajax/productdeliverycalendar/?sku=…` and `hiroshi.php?jp/products/<id>`.

None of those paths exists in this repository, in the route tree, or in the sitemap. All of them return 404 today. Google is working through a very large backlog of remembered URLs and recording that they are gone.

**This is mostly not a defect, and the count is not a measure of site health.** Three genuine issues were found inside it, and they are separated out below.

## Evidence

### The reported URLs are not this site's

The Examples table for "Not found (404)", read directly in Search Console:

```
https://tdmgroups.com/prize/33056274/                              Dec 8, 2026
https://tdmgroups.com/prize/243639961/                             Dec 8, 2026
https://tdmgroups.com/prize/287045517                              Dec 8, 2026
https://tdmgroups.com/ajax/productdeliverycalendar/?sku=58521068&offset=   Dec 8, 2026
https://tdmgroups.com/jp/products/130613577                        Dec 8, 2026
https://tdmgroups.com/jp/products/227641789                        Dec 8, 2026
https://tdmgroups.com/prize/300520072//                            Dec 8, 2026
```

`grep` across `src/` and `public/` for `prize`, `jp/products` and `productdeliverycalendar` returns nothing. The sitemap contains none of them. The application has no dynamic route segments, so no such path can ever match a page.

### Where the other categories come from

| Category | What the examples actually are |
| --- | --- |
| **Server error (5xx)** — 5,860 | The same legacy family: `/jp/products/259250133`, `/prize/37313274/`, and malformed `/jp/products/237936880 class=`. Not current pages. |
| **Blocked due to access forbidden (403)** — 6,251 | `hiroshi.php?jp/products/<id>`, last crawled 17–18 October 2026. A PHP endpoint this project does not have. |
| **Alternate page with proper canonical tag** — 109,025 | `/?products/688035`, `/?sc_e=j_as_cl_ft_n` — legacy query-string URLs that land on the real home page and are correctly canonicalised to `https://tdmgroups.com/`. Also `http://tdmgroups.com/` and this site's own `/media-house?tab=…` filters. |
| **Page with redirect** — 10,593 | Largely the trailing-slash variants of the legacy family, which the server redirected before answering 404. |
| **Soft 404** — 719 | Mostly legacy `/jp/products/*` and `hiroshi.php*` from 31 July 2026 — **plus `https://tdmgroups.com/contact`**, crawled 20 October 2026. |

### Why it surfaced now

The Page indexing graph is flat for most of the reporting window and spikes almost vertically in the last days of November and the first week of December. "Server error (5xx)", "Blocked due to access forbidden (403)", "Soft 404" and "Alternate page with proper canonical tag" all carry **First detected: 12/5/26** — two days after the technical SEO release went live on 3 December, and two days after the sitemap was submitted.

The most plausible reading is that submitting a sitemap and making the site healthy and responsive prompted Google to revisit a large dormant backlog of URLs it still associates with this domain. That is a change in Google's crawling behaviour, not a change in the site's correctness.

## The three genuine issues inside the noise

### 1. `/contact` was a Soft 404 — already fixed, needs revalidation

`https://tdmgroups.com/contact` appears in the Soft 404 report, last crawled **20 October 2026**. At that date the page had no `<h1>` and little server-rendered text, so Google judged it an error page.

Verified on production today:

```
/contact → 200, h1 count: 1, h1 text: "Need better results?",
           canonical: true, ld+json: true, 44,247 bytes
```

The SEO release in `49ad44a` fixed this. The Search Console record predates the fix. It needs a URL Inspection and a validation request, nothing more.

### 2. Unknown paths were redirected before being refused — fixed in this branch

Any path ending in a slash was redirected to its slashless form before the application was consulted, including paths that never existed. `/prize/33056274/` answered `308 → /prize/33056274`, and only the second request returned 404.

With more than a million such URLs in Google's queue, roughly half of them carrying a trailing slash, this doubled the number of requests Google had to make and filed them under "Page with redirect".

Fixed in `src/server.ts`: a path that matches a real page still gets its permanent redirect; anything else is rewritten in place, so the 404 arrives on the first request. Removing the redirect also removed a 307 the router issued for the same paths, which was worse — a *temporary* redirect telling Google to keep trying.

### 3. HTTP is still served as a duplicate — not fixable in code

`http://tdmgroups.com/` returns 200 instead of redirecting, and Search Console confirms it under "Alternate page with proper canonical tag". This needs **Always Use HTTPS** switched on at Cloudflare. It has been open since the SEO release and is unchanged.

## The 5xx: what can and cannot be concluded

5,860 URLs are recorded as returning a server error, first detected 5 December, examples last crawled 8 December. This is the one category that would represent a real failure, so it was tested hard:

* Every 5xx example URL returns **404** today, repeatedly.
* A burst of 25 concurrent requests to random `/prize/*` paths returned 404 on all 25 — no errors under load.
* Deliberately hostile inputs — a 2,000-character path, 20 levels of nesting, 60 query parameters, a 3,000-character query value, double-encoded traversal, malformed percent escapes, backslashes, semicolons, the `%20class=` variants from the report itself — produced 400, 404 or 308, never a 5xx.
* No user-agent-dependent behaviour: Googlebot receives the same responses.

**No server error is reproducible.** The records describe a window between roughly 5 and 8 December.

The most likely explanation, given the timing, is that the crawl surge drove request volume far above anything this site normally sees and the Worker returned errors for part of that window — Cloudflare Workers plans have request and resource ceilings, and an abrupt backlog crawl of a million-URL queue is exactly the shape of traffic that reaches them.

**This is a hypothesis, not a finding.** Confirming it needs Cloudflare observability for 5–8 December: Workers invocation counts, error rates and any limit or 1027-class events. That data requires dashboard access, which is not available from here. Until someone checks it, the 5xx cause is **open**, and the fix in item 2 above is worth having regardless, because it cuts the request volume from that backlog roughly in half.

## What must not be done

* **Do not block the legacy patterns in robots.txt.** It is the obvious-looking move and it backfires: Google then cannot see the 404, so the URLs stay in the report longer instead of dropping out.
* **Do not redirect the legacy URLs to the home page.** They have no equivalent here. Mass redirects to `/` are treated as soft 404s and devalue the target.
* **Do not try to reduce the number.** It is a backlog being worked through. It will fall as Google recrawls, over weeks to months, and the rate is not under this site's control.

## Open questions

1. **Cloudflare observability for 5–8 December** — the only way to settle the 5xx cause.
2. **The origin of the legacy URL family** — former owner of the domain, an earlier site on it, or a historical compromise. The Internet Archive was offline throughout this investigation, so the domain's history could not be checked. This affects nothing operationally: the correct response to all of those URLs is 404 either way.
