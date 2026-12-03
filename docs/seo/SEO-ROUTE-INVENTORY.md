# SEO route inventory — tdmgroups.com

Verified on 3 December 2026 against `src/routeTree.gen.ts` (the generated TanStack route tree) and a production build of the Cloudflare Worker running locally in workerd. Every route is a static file route; the site has no dynamic (`$param`) or nested layout routes.

The source of truth for indexable pages is the `seoPages` list in [src/lib/seo.ts](../../src/lib/seo.ts). The sitemap, every page's `<head>` and the SEO checks all read from it. `npm run test:seo` fails if an HTML route is missing from that list.

## Indexable pages (12)

All return HTTP 200, are server-rendered, carry `index, follow`, have a self-referencing canonical, and are listed in `/sitemap.xml`.

| Path | Canonical URL | `<title>` | Page schema | H1 |
| --- | --- | --- | --- | --- |
| `/` | https://tdmgroups.com/ | TDM Groups — Digital marketing & technology company | WebPage (+ Organization, WebSite) | 1 |
| `/about-us` | https://tdmgroups.com/about-us | About TDM Groups — AI-powered business consulting | AboutPage | 1 |
| `/services` | https://tdmgroups.com/services | Marketing, Website, CRM, ERP & AI Services — TDM Groups | CollectionPage + ItemList of the 7 services | 1 |
| `/media-house` | https://tdmgroups.com/media-house | MediaHouse — Brand & Digital Creative — TDM Groups | WebPage + Service | 1 |
| `/ads` | https://tdmgroups.com/ads | Performance Marketing & Ads — TDM Groups | WebPage + Service | 1 |
| `/websites` | https://tdmgroups.com/websites | Websites That Convert — TDM Groups | WebPage + Service | 1 |
| `/crm` | https://tdmgroups.com/crm | CRM Setup & Customisation — TDM Groups | WebPage + Service | 1 |
| `/erp` | https://tdmgroups.com/erp | ERP & HRMS Systems — TDM Groups | WebPage + Service | 1 |
| `/automation` | https://tdmgroups.com/automation | Workflow Automation for Business — TDM Groups | WebPage + Service | 1 |
| `/ai-agents` | https://tdmgroups.com/ai-agents | AI Agents for Business — TDM Groups | WebPage + Service | 1 |
| `/tdm-mindset` | https://tdmgroups.com/tdm-mindset | The TDM Mindset — TDM Groups | WebPage | 1 |
| `/contact` | https://tdmgroups.com/contact | Contact TDM Groups — Let’s grow | ContactPage | 1 |

Every page except the home page also has a BreadcrumbList: Home › Page. The seven service pages use Home › Services › Page.

## Non-indexable and excluded URLs

| URL / pattern | Response | Indexing treatment | Reason |
| --- | --- | --- | --- |
| `/sitemap.xml` | 200, `application/xml` | Not in sitemap (not a page) | Server route that generates the sitemap |
| `/robots.txt`, `/llms.txt` | 200, `text/plain` | Not in sitemap | Static crawler files in `public/` |
| `/logo.png`, `/og-image.png`, favicons, `/assets/*` | 200 | Not in sitemap | Static assets (`/assets/*` is cached immutable for a year) |
| `/_serverFn/*` | POST endpoints | Not linked, not in sitemap | TanStack Start's internal server-function RPC; not public pages |
| Any unknown path | **404** with the "Page not found" page | Not indexable (404 status) | Correct error handling, verified |
| Server error | **500** with a plain error page | Not indexable (500 status) | `src/server.ts` and `src/start.ts` already return a real 500 |
| `/media-house?tab=…&kind=…` | 200 | Canonical → `/media-house` | Query parameters only filter the reels on screen |
| Any page with tracking parameters (`?utm_…`) | 200 | Canonical → parameter-free URL | Duplicate of the clean URL |
| `/page/` (trailing slash) | **308** → `/page` | Redirected | Was a temporary 307; now permanent (`src/server.ts`) |
| `https://www.tdmgroups.com/*` | **301** → `https://tdmgroups.com/*` | Redirected, once deployed | Was a 200 duplicate (`src/server.ts`) |
| `http://tdmgroups.com/*`, `http://www.tdmgroups.com/*` | 200 duplicate today | Canonical → https | Needs the HTTPS redirect switched on at Cloudflare/Lovable; see the report |
| Lovable preview and `*.lovable.app` hosts | 200 | Canonical → https://tdmgroups.com | Canonicals always point to production |
| `/#formats`, `/#reviews` (nav "Work", "Reviews") | 200 | Same document as `/` | In-page anchors on the home page |

## Internal linking

Every page renders the same primary navigation, including the Services menu, and footer. Together they link all 12 indexable pages. The crawl found 12 internal link targets and all return 200; there are no broken links and no orphan pages. The services page links to each of the seven service pages, and the shared navigation puts `/contact` one click from every page.

## Keeping this current

1. Add the route file in `src/routes/` (the route tree regenerates on `npm run dev` / `npm run build`).
2. Add an entry to `seoPages` in `src/lib/seo.ts`, and use `head: () => seoHead("/new-path")` in the route.
3. Run `npm run build`, serve the build (see the report), then `npm run test:seo -- <url>`.
4. Update the tables above.
