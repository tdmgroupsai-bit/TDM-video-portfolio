#!/usr/bin/env node
/**
 * SEO regression checks against a running build of the site.
 *
 *   npm run build && npm run preview          # in one terminal
 *   npm run test:seo -- http://localhost:4173 # in another
 *
 * or point it at the live site: npm run test:seo -- https://tdmgroups.com
 *
 * Everything is checked on the real responses: robots.txt, sitemap.xml, every
 * route in src/routeTree.gen.ts, every URL in the sitemap and every internal
 * link found on those pages. A new HTML route fails until it has an entry in
 * src/lib/seo.ts (canonical, title, description, social card, JSON-LD) or is
 * explicitly noindex and kept out of the sitemap.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const base = (process.argv[2] ?? process.env.SEO_BASE_URL ?? "").replace(/\/+$/, "");
if (!base) {
  console.error("Usage: npm run test:seo -- <base-url>   e.g. http://localhost:4173");
  process.exit(2);
}

const seoSource = readFileSync(`${root}/src/lib/seo.ts`, "utf8");
const SITE_URL = /export const SITE_URL = "([^"]+)"/.exec(seoSource)?.[1];
const routeTree = readFileSync(`${root}/src/routeTree.gen.ts`, "utf8");
const routePaths = [
  ...(/export interface FileRoutesByFullPath \{([\s\S]*?)\n\}/.exec(routeTree)?.[1] ?? "").matchAll(
    /^\s*'([^']+)':/gm,
  ),
].map((match) => match[1]);

/** Hostnames that must never appear in production metadata. */
const LEAKY_HOSTS = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "lovable.app",
  "lovableproject.com",
  "lovable.dev",
  "workers.dev",
  "pages.dev",
  "github.com",
  "githubusercontent.com",
];

const failures = [];
const warnings = [];
let passed = 0;
const check = (ok, message) => (ok ? passed++ : failures.push(message));
const warn = (message) => warnings.push(message);

const responses = new Map();
async function get(path, { redirect = "follow" } = {}) {
  const key = `${redirect} ${path}`;
  if (!responses.has(key)) {
    responses.set(
      key,
      fetch(`${base}${path}`, { redirect, headers: { "user-agent": "tdm-seo-check" } }).then(
        async (response) => ({
          status: response.status,
          type: response.headers.get("content-type") ?? "",
          location: response.headers.get("location"),
          body: redirect === "manual" ? "" : await response.text(),
        }),
      ),
    );
  }
  return responses.get(key);
}

// ---------- tiny HTML helpers (server-rendered markup, quoted attributes) ----------
const decode = (value) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const attrs = (tag) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)]
      .slice(1)
      .map(([, k, v]) => [k.toLowerCase(), decode(v ?? "")]),
  );
const tags = (html, name) =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => attrs(m[0]));
const headOf = (html) => /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? "";
const bodyOf = (html) => /<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? "";
const metaContent = (head, key) =>
  tags(head, "meta")
    .filter((m) => m.name === key || m.property === key)
    .map((m) => m.content);

/** Minimal XML well-formedness: declaration plus balanced, properly nested tags. */
function wellFormedXml(xml) {
  if (!xml.startsWith('<?xml version="1.0"')) return "missing XML declaration";
  const stack = [];
  for (const [, close, name, selfClose] of xml
    .replace(/<\?[\s\S]*?\?>/g, "")
    .matchAll(/<(\/?)([\w:-]+)[^>]*?(\/?)>/g)) {
    if (selfClose) continue;
    if (!close) stack.push(name);
    else if (stack.pop() !== name) return `mismatched </${name}>`;
  }
  return stack.length ? `unclosed <${stack.at(-1)}>` : null;
}

const pathOf = (href) => {
  const url = new URL(href, `${SITE_URL}/`);
  return url.pathname;
};
const isInternal = (href) =>
  href &&
  !href.startsWith("//") &&
  (href.startsWith("/") || href.startsWith(`${SITE_URL}/`) || href === SITE_URL);

// ---------- robots.txt ----------
check(
  SITE_URL?.startsWith("https://"),
  `SITE_URL in src/lib/seo.ts must be https (got ${SITE_URL})`,
);
const robots = await get("/robots.txt");
check(robots.status === 200, `/robots.txt returned ${robots.status}`);
check(robots.type.startsWith("text/plain"), `/robots.txt content-type is ${robots.type}`);
check(
  robots.body.includes(`Sitemap: ${SITE_URL}/sitemap.xml`),
  "/robots.txt does not declare the sitemap",
);
{
  // No group that applies to Googlebot, Bingbot or everyone may block the site.
  const groups = robots.body.split(/\n\s*\n/);
  for (const group of groups) {
    const agents = [...group.matchAll(/^user-agent:\s*(.+)$/gim)].map((m) =>
      m[1].trim().toLowerCase(),
    );
    const blocksAll = /^disallow:\s*\/\s*$/im.test(group);
    const important = agents.some((a) =>
      ["*", "googlebot", "bingbot", "twitterbot", "facebookexternalhit"].includes(a),
    );
    check(!(blocksAll && important), `/robots.txt blocks the whole site for ${agents.join(", ")}`);
  }
}

// ---------- sitemap.xml ----------
const sitemap = await get("/sitemap.xml");
check(sitemap.status === 200, `/sitemap.xml returned ${sitemap.status}`);
check(
  /^(application|text)\/xml/.test(sitemap.type),
  `/sitemap.xml content-type is ${sitemap.type}`,
);
const xmlError = wellFormedXml(sitemap.body);
check(!xmlError, `/sitemap.xml is not well-formed XML: ${xmlError}`);
check(
  /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(sitemap.body),
  "/sitemap.xml is missing the sitemaps.org urlset namespace",
);
const sitemapUrls = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
check(sitemapUrls.length > 0, "/sitemap.xml lists no URLs");
check(
  sitemapUrls.length === (sitemap.body.match(/<url>/g) ?? []).length,
  "/sitemap.xml has a <url> without exactly one <loc>",
);
check(new Set(sitemapUrls).size === sitemapUrls.length, "/sitemap.xml lists a URL twice");
for (const loc of sitemapUrls) {
  const url = new URL(loc);
  check(url.origin === SITE_URL, `sitemap URL not on ${SITE_URL}: ${loc}`);
  check(!url.search && !url.hash, `sitemap URL has a query or fragment: ${loc}`);
  check(
    url.pathname === "/" || !url.pathname.endsWith("/"),
    `sitemap URL has a trailing slash: ${loc}`,
  );
}
const sitemapPaths = new Set(sitemapUrls.map(pathOf));

// ---------- pages ----------
const pages = new Map(); // path -> { title, description }
const linkedPaths = new Set();
const staticRoutes = routePaths.filter((path) => !path.includes("$"));
for (const path of routePaths.filter((path) => path.includes("$"))) {
  warn(`dynamic route ${path} is not crawled directly; its URLs are checked through the sitemap`);
}

async function checkPage(path) {
  const page = await get(path);
  if (!page.type.includes("text/html")) return false;
  const where = `${path}:`;
  const head = headOf(page.body);
  const body = bodyOf(page.body);
  check(page.status === 200, `${where} returned ${page.status}`);

  const robotsMeta = metaContent(head, "robots").join(",").toLowerCase();
  const noindex = robotsMeta.includes("noindex");
  if (noindex) {
    check(!sitemapPaths.has(path), `${where} is noindex but listed in the sitemap`);
    return true;
  }
  check(
    sitemapPaths.has(path),
    `${where} is an indexable page missing from the sitemap (add it to src/lib/seo.ts)`,
  );

  const titles = [...head.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => decode(m[1]).trim());
  check(titles.length === 1 && titles[0], `${where} needs exactly one non-empty <title>`);
  const descriptions = metaContent(head, "description");
  check(
    descriptions.length === 1 && descriptions[0],
    `${where} needs exactly one meta description`,
  );
  const [title = "", description = ""] = [titles[0], descriptions[0]];
  if (title.length > 60) warn(`${where} title is ${title.length} characters (may be truncated)`);
  if (description.length > 160)
    warn(`${where} description is ${description.length} characters (may be truncated)`);
  pages.set(path, { title, description });

  const canonicals = tags(head, "link").filter((l) => l.rel === "canonical");
  const expected = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
  check(
    canonicals.length === 1,
    `${where} needs exactly one canonical link (has ${canonicals.length})`,
  );
  check(
    canonicals[0]?.href === expected,
    `${where} canonical is ${canonicals[0]?.href}, expected ${expected}`,
  );

  for (const key of [
    "og:title",
    "og:description",
    "og:type",
    "og:url",
    "og:image",
    "og:site_name",
    "twitter:card",
    "twitter:title",
    "twitter:description",
    "twitter:image",
  ]) {
    const values = metaContent(head, key);
    check(values.length === 1 && values[0], `${where} needs exactly one ${key}`);
  }
  check(
    metaContent(head, "og:url")[0] === expected,
    `${where} og:url does not match the canonical`,
  );
  for (const key of ["og:image", "twitter:image"]) {
    const image = metaContent(head, key)[0] ?? "";
    check(
      image.startsWith(`${SITE_URL}/`),
      `${where} ${key} is not an absolute ${SITE_URL} URL: ${image}`,
    );
    if (image.startsWith(`${SITE_URL}/`)) {
      const asset = await get(new URL(image).pathname, { redirect: "manual" });
      check(
        asset.status === 200 && asset.type.startsWith("image/"),
        `${where} ${key} ${image} is not a reachable image (${asset.status} ${asset.type})`,
      );
    }
  }

  const h1s = body.match(/<h1\b/gi) ?? [];
  check(h1s.length === 1, `${where} has ${h1s.length} <h1> elements, expected 1`);
  // Headings may step back up freely but never skip a level going down.
  const levels = [...body.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  levels.forEach((level, index) => {
    const previous = levels[index - 1] ?? 0;
    check(level <= previous + 1, `${where} heading jumps from h${previous} to h${level}`);
  });

  // Structured data: every block parses and the page graph is consistent.
  const blocks = [
    ...page.body.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((m) => m[1]);
  check(blocks.length >= 1, `${where} has no JSON-LD`);
  for (const block of blocks) {
    let data;
    try {
      data = JSON.parse(block);
    } catch (error) {
      check(false, `${where} malformed JSON-LD: ${error.message}`);
      continue;
    }
    check(
      data["@context"] === "https://schema.org",
      `${where} JSON-LD @context is ${data["@context"]}`,
    );
    const graph = data["@graph"] ?? [data];
    const ofType = (type) => graph.filter((node) => [].concat(node["@type"]).includes(type));
    const ids = graph.map((node) => node["@id"]).filter(Boolean);
    check(new Set(ids).size === ids.length, `${where} JSON-LD has duplicate @id values`);
    const org = ofType("Organization")[0];
    check(
      org?.name && org.url === `${SITE_URL}/` && org.logo,
      `${where} JSON-LD Organization is incomplete`,
    );
    check(ofType("WebSite")[0]?.url === `${SITE_URL}/`, `${where} JSON-LD WebSite url is wrong`);
    const webPage = graph.find((node) => /Page$/.test([].concat(node["@type"])[0] ?? ""));
    check(
      webPage?.url === expected,
      `${where} JSON-LD WebPage url is ${webPage?.url}, expected ${expected}`,
    );
    check(webPage?.name === title, `${where} JSON-LD WebPage name does not match the <title>`);
    if (path !== "/") {
      const items = ofType("BreadcrumbList")[0]?.itemListElement ?? [];
      check(
        items.at(-1)?.item === expected,
        `${where} JSON-LD breadcrumb does not end at the page`,
      );
      check(
        items[0]?.item === `${SITE_URL}/`,
        `${where} JSON-LD breadcrumb does not start at home`,
      );
      items.forEach((item, index) =>
        check(item.position === index + 1, `${where} breadcrumb positions are not 1..n`),
      );
    }
    for (const node of ofType("Service")) {
      check(
        node.provider?.["@id"] === org?.["@id"],
        `${where} Service provider is not the Organization`,
      );
    }
    check(
      !ofType("AggregateRating").length && !ofType("Review").length,
      `${where} JSON-LD has rating/review markup`,
    );
    // Every URL in the graph lives on the production site (or is the WhatsApp link).
    for (const [, url] of JSON.stringify(data).matchAll(/"(https?:\/\/[^"]+)"/g)) {
      if (url === "https://schema.org") continue;
      check(
        url.startsWith(`${SITE_URL}/`) || url.startsWith("https://wa.me/"),
        `${where} JSON-LD links off-site: ${url}`,
      );
    }
  }

  // Nothing in the head may point at a dev, preview or repository host.
  for (const host of LEAKY_HOSTS) {
    check(!head.includes(host), `${where} head metadata mentions ${host}`);
  }

  for (const image of tags(body, "img")) {
    check("alt" in image, `${where} <img src="${image.src}"> has no alt attribute`);
  }
  for (const anchor of tags(body, "a")) {
    if (isInternal(anchor.href)) linkedPaths.add(pathOf(anchor.href));
  }
  return true;
}

for (const path of staticRoutes) {
  const isPage = await checkPage(path);
  if (!isPage) {
    const response = await get(path);
    check(response.status === 200, `${path} returned ${response.status}`);
    check(!sitemapPaths.has(path), `${path} is not an HTML page but is listed in the sitemap`);
  }
}
for (const path of sitemapPaths) {
  if (!staticRoutes.includes(path))
    check(await checkPage(path), `sitemap URL ${path} is not an HTML page`);
}

// Unique titles and descriptions across indexable pages.
for (const field of ["title", "description"]) {
  const seen = new Map();
  for (const [path, page] of pages) {
    check(!seen.has(page[field]), `${path} has the same ${field} as ${seen.get(page[field])}`);
    seen.set(page[field], path);
  }
}

// Internal links resolve, and no indexable page is orphaned.
for (const path of linkedPaths) {
  const response = await get(path);
  check(response.status === 200, `internal link to ${path} returns ${response.status}`);
}
for (const path of sitemapPaths) {
  if (path !== "/")
    check(linkedPaths.has(path), `${path} is not linked from any crawled page (orphan)`);
}

// Error handling and URL normalisation.
const missing = await get("/__seo-check-missing-page__");
check(missing.status === 404, `unknown URLs return ${missing.status}, expected 404`);
const slash = await get("/about-us/", { redirect: "manual" });
check(
  [301, 308].includes(slash.status) && slash.location?.replace(base, "") === "/about-us",
  `/about-us/ should permanently redirect to /about-us (got ${slash.status} ${slash.location})`,
);
// The slash redirect must never send visitors to another host.
const offsite = await get("//seo-check.invalid/", { redirect: "manual" });
check(
  !offsite.location?.replace(base, "").startsWith("//"),
  `//seo-check.invalid/ redirects off-site (Location: ${offsite.location})`,
);
const withQuery = await get("/media-house?tab=real-estate");
check(
  tags(headOf(withQuery.body), "link").find((l) => l.rel === "canonical")?.href ===
    `${SITE_URL}/media-house`,
  "/media-house?tab=… canonical should drop the query string",
);

// URLs this site never had, which Search Console still reports in the millions
// (see docs/seo/GSC-ROOT-CAUSE-REPORT.md). Each must answer 404 in one hop: a
// redirect first doubles the crawling and files them under "Page with
// redirect". These paths are only examples of patterns, never real routes.
for (const path of [
  "/prize/287045517",
  "/prize/33056274/",
  "/prize/300520072//",
  "/jp/products/130613577",
  "/jp/products/237936880%20class=",
  "/ajax/productdeliverycalendar/?sku=58521068&offset=",
  "/hiroshi.php?jp/products/7487213",
  "/wp-login.php",
  "/category/news/",
]) {
  const legacy = await get(path, { redirect: "manual" });
  check(
    legacy.status === 404,
    `${path} should answer 404 directly, without a redirect (got ${legacy.status}${
      legacy.location ? ` -> ${legacy.location}` : ""
    })`,
  );
}

// Legacy query-string URLs land on a real page, so they must point back to it
// rather than stand as duplicates of their own.
for (const path of ["/?products/688035", "/?sc_e=j_as_cl_ft_n", "/?utm_source=newsletter"]) {
  const legacyQuery = await get(path);
  check(legacyQuery.status === 200, `${path} should still serve the home page`);
  check(
    tags(headOf(legacyQuery.body), "link").find((l) => l.rel === "canonical")?.href ===
      `${SITE_URL}/`,
    `${path} should keep the canonical pointing at ${SITE_URL}/`,
  );
}

// Real pages must keep their one-hop slash redirect.
for (const path of ["/services/", "/contact/"]) {
  const realSlash = await get(path, { redirect: "manual" });
  check(
    [301, 308].includes(realSlash.status) &&
      realSlash.location?.replace(base, "") === path.replace(/\/$/, ""),
    `${path} should permanently redirect to ${path.replace(/\/$/, "")} (got ${realSlash.status} ${realSlash.location})`,
  );
}

for (const message of warnings) console.log(`  warn  ${message}`);
for (const message of failures) console.log(`  FAIL  ${message}`);
console.log(
  `\nSEO checks against ${base}: ${passed} passed, ${failures.length} failed, ${warnings.length} warnings` +
    ` (${pages.size} indexable pages, ${sitemapUrls.length} sitemap URLs, ${linkedPaths.size} internal link targets)`,
);
process.exit(failures.length ? 1 : 0);
