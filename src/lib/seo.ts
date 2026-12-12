/**
 * Search and social metadata for every public page, kept in one place: each
 * route's `head`, the XML sitemap (/sitemap.xml) and the SEO checks
 * (scripts/seo-check.mjs) all read from here, so a page can't go live without
 * a title, description, canonical URL, social card and structured data.
 *
 * Adding a page: add its route file, then an entry below, and use
 * `head: () => seoHead("/your-path")` in the route. The SEO checks fail for
 * any HTML route that is missing from this list.
 */
import { contactDetails, servicePaths } from "@/components/site/service-links";
import type { FileRoutesByFullPath } from "@/routeTree.gen";

/** The one production origin: canonicals, sitemap and social URLs all use it. */
export const SITE_URL = "https://tdmgroups.com";
export const SITE_NAME = "TDM Groups";

/** Real brand assets in /public, served at stable URLs. */
const SOCIAL_IMAGE = {
  path: "/og-image.png",
  type: "image/png",
  width: 1200,
  height: 630,
  alt: "TDM Groups logo",
};
const LOGO = { path: "/logo.png", width: 1600, height: 584 };

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const LOGO_ID = `${SITE_URL}/#logo`;

type PagePath = keyof FileRoutesByFullPath;

type SeoPage = {
  path: PagePath;
  /** The <title>, unique per page. */
  title: string;
  /** The meta description, unique per page. */
  description: string;
  /** Social card copy, when it differs from the title / description. */
  socialTitle?: string;
  socialDescription?: string;
  /** schema.org page type; plain WebPage unless the page is something more specific. */
  kind?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage";
  /** The page's name in breadcrumbs; the home page has none. */
  crumb?: string;
  /** Set on pages that describe one of our services. */
  service?: { name: string; serviceType: string };
};

const HOME_DESCRIPTION =
  "TDM Groups is a digital marketing and technology company: performance ads, SEO, websites, CRM, automation and AI agents that turn attention into leads, sales and growth.";

/** Every indexable page, in the order the sitemap lists them. */
export const seoPages = [
  {
    path: "/",
    title: "TDM Groups — Digital marketing & technology company",
    description: HOME_DESCRIPTION,
    socialTitle: "TDM Groups — Make attention mean something",
    socialDescription:
      "Performance marketing, high-converting websites and smart automation for businesses that want real growth.",
  },
  {
    path: "/about-us",
    title: "About TDM Groups — AI-powered business consulting",
    description:
      "TDM Groups is an AI-powered business consulting company. We give you the tools to automate your operations and grow your sales, backed by deep market understanding and sharp strategy.",
    socialTitle: "About TDM Groups — Where clicks become growth",
    socialDescription:
      "AI-powered business consulting: tools to automate your operations and grow your sales.",
    kind: "AboutPage",
    crumb: "About us",
  },
  {
    path: "/services",
    title: "Marketing, Website, CRM, ERP & AI Services — TDM Groups",
    description:
      "MediaHouse, Ads, Websites, CRM, ERP, Automations and AI Agents — creative, marketing and technology services from TDM Groups, built to turn attention into growth.",
    socialTitle: "Services — TDM Groups",
    socialDescription:
      "Everything your business needs to grow — creative, marketing and technology.",
    kind: "CollectionPage",
    crumb: "Services",
  },
  {
    path: "/media-house",
    title: "MediaHouse — Brand & Digital Creative — TDM Groups",
    description:
      "TDM Groups' in-house creative studio: brand identity, ad reels, social media content and ad creatives built to stand out and perform.",
    crumb: "MediaHouse",
    service: { name: "MediaHouse", serviceType: "Content & creative studio" },
  },
  {
    path: "/ads",
    title: "Performance Marketing & Ads — TDM Groups",
    description:
      "Google and Meta ad campaigns from TDM Groups that pay for themselves: search, Performance Max, YouTube, Meta lead ads, Click-to-WhatsApp and retargeting, with ₹230 Cr+ in client sales generated.",
    crumb: "Ads",
    service: { name: "Performance Marketing & Ads", serviceType: "Performance marketing" },
  },
  {
    path: "/websites",
    title: "Websites That Convert — TDM Groups",
    description:
      "Fast, conversion-focused websites, landing pages and e-commerce stores from TDM Groups, with industry expertise across real estate, healthcare, retail and more.",
    crumb: "Websites",
    service: { name: "Websites", serviceType: "Websites & landing pages" },
  },
  {
    path: "/crm",
    title: "CRM Setup & Customisation — TDM Groups",
    description:
      "A CRM built around how your team sells: every lead captured from ads, website, WhatsApp and calls, auto-assigned, followed up on time and tracked to the sale.",
    crumb: "CRM",
    service: { name: "CRM Setup & Customisation", serviceType: "Customer relationship management" },
  },
  {
    path: "/erp",
    title: "ERP & HRMS Systems — TDM Groups",
    description:
      "Custom ERP and HRMS from TDM Groups: inventory, purchase, GST billing, accounts, payroll and live reports in one connected system built around your business.",
    crumb: "ERP",
    service: { name: "ERP & HRMS Systems", serviceType: "ERP, HRMS & business systems" },
  },
  {
    path: "/automation",
    title: "Workflow Automation for Business — TDM Groups",
    description:
      "How TDM Groups automates businesses with CRM, ERP, HRMS, workflow automation and AI agents — every lead captured, every task on time.",
    socialTitle: "CRM, Automation & AI — TDM Groups",
    crumb: "Automations",
    service: { name: "Workflow Automation", serviceType: "Workflow automation" },
  },
  {
    path: "/ai-agents",
    title: "AI Agents for Business — TDM Groups",
    description:
      "Custom AI agents trained on your business that answer customers, qualify leads and book appointments 24/7 on your website, WhatsApp and internal tools.",
    crumb: "AI Agents",
    service: { name: "AI Agents for Business", serviceType: "AI agents & AI tools" },
  },
  {
    path: "/tdm-mindset",
    title: "The TDM Mindset — TDM Groups",
    description:
      "The Purple Cow Effect, the Butterfly Effect and the TDM Effect: the three ideas behind how TDM Groups grows brands.",
    socialTitle: "The TDM Mindset — Three ideas behind every win",
    socialDescription:
      "Stand out, sharpen every small step and connect it all. How TDM Groups thinks about growth.",
    crumb: "The TDM Mindset",
  },
  {
    path: "/contact",
    title: "Contact TDM Groups — Let’s grow",
    description:
      "Tell TDM Groups about your goal. We’ll bring the strategy, the technology and the campaigns built to move the numbers.",
    socialDescription: "Share your goal, get a growth plan, launch and scale with TDM Groups.",
    kind: "ContactPage",
    crumb: "Contact",
  },
] as const satisfies readonly SeoPage[];

export type IndexablePath = (typeof seoPages)[number]["path"];

/**
 * Every real page path, for code that must tell a route from a path we never
 * had. `src/server.ts` uses it so that only a real page redirects "/page/" to
 * "/page": anything else goes straight to its 404 instead of a redirect first.
 */
export const indexablePaths: readonly string[] = seoPages.map((page) => page.path);

/** The canonical, absolute URL of a path on the production site. */
export const canonicalUrl = (path: string) =>
  path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;

const pageFor = (path: IndexablePath): SeoPage => {
  const page = seoPages.find((entry) => entry.path === path);
  if (!page) throw new Error(`No SEO entry for ${path}`);
  return page;
};

const servicesPage = pageFor("/services");
/** Service pages, in the order the services page lists them. */
const servicePages = Object.values(servicePaths).map((path) => pageFor(path));

function organization() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description: HOME_DESCRIPTION,
    logo: {
      "@type": "ImageObject",
      "@id": LOGO_ID,
      url: canonicalUrl(LOGO.path),
      contentUrl: canonicalUrl(LOGO.path),
      width: LOGO.width,
      height: LOGO.height,
      caption: SITE_NAME,
    },
    image: { "@id": LOGO_ID },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: `+${contactDetails.whatsapp}`,
      url: `https://wa.me/${contactDetails.whatsapp}`,
    },
  };
}

function website() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    description: HOME_DESCRIPTION,
    publisher: { "@id": ORGANIZATION_ID },
    inLanguage: "en",
  };
}

function breadcrumb(page: SeoPage) {
  const trail = [{ name: "Home", url: canonicalUrl("/") }];
  if (page.service) trail.push({ name: servicesPage.crumb!, url: canonicalUrl(servicesPage.path) });
  trail.push({ name: page.crumb ?? page.title, url: canonicalUrl(page.path) });
  return {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl(page.path)}#breadcrumb`,
    itemListElement: trail.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

/** The JSON-LD graph for a page: who we are, the site, the page and what it's about. */
function structuredData(page: SeoPage, extra: Record<string, unknown>[] = []) {
  const url = canonicalUrl(page.path);
  const isHome = page.path === "/";
  const webPage: Record<string, unknown> = {
    "@type": page.kind ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    isPartOf: { "@id": WEBSITE_ID },
    inLanguage: "en",
  };
  const graph: Record<string, unknown>[] = [organization(), website(), webPage];

  if (isHome || page.kind === "AboutPage") webPage["about"] = { "@id": ORGANIZATION_ID };
  if (!isHome) {
    graph.push(breadcrumb(page));
    webPage["breadcrumb"] = { "@id": `${url}#breadcrumb` };
  }

  if (page.service) {
    const serviceId = `${url}#service`;
    webPage["mainEntity"] = { "@id": serviceId };
    graph.push({
      "@type": "Service",
      "@id": serviceId,
      name: page.service.name,
      serviceType: page.service.serviceType,
      description: page.description,
      url,
      provider: { "@id": ORGANIZATION_ID },
    });
  }

  if (page.path === servicesPage.path) {
    webPage["mainEntity"] = {
      "@type": "ItemList",
      itemListElement: servicePages.map((service, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: service.crumb,
        url: canonicalUrl(service.path),
      })),
    };
  }

  graph.push(...extra);
  return { "@context": "https://schema.org", "@graph": graph };
}

/**
 * A page's head: title, description, robots, canonical, Open Graph, Twitter
 * card and JSON-LD. Use as `head: () => seoHead("/path")`. `extraGraph` adds
 * page-specific JSON-LD nodes (e.g. an FAQPage) to the same graph.
 */
export function seoHead(path: IndexablePath, extraGraph: Record<string, unknown>[] = []) {
  const page = pageFor(path);
  const url = canonicalUrl(page.path);
  const socialTitle = page.socialTitle ?? page.title;
  const socialDescription = page.socialDescription ?? page.description;
  const image = canonicalUrl(SOCIAL_IMAGE.path);

  return {
    meta: [
      { title: page.title },
      { name: "description", content: page.description },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:title", content: socialTitle },
      { property: "og:description", content: socialDescription },
      { property: "og:image", content: image },
      { property: "og:image:type", content: SOCIAL_IMAGE.type },
      { property: "og:image:width", content: String(SOCIAL_IMAGE.width) },
      { property: "og:image:height", content: String(SOCIAL_IMAGE.height) },
      { property: "og:image:alt", content: SOCIAL_IMAGE.alt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: socialTitle },
      { name: "twitter:description", content: socialDescription },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: SOCIAL_IMAGE.alt },
      { "script:ld+json": structuredData(page, extraGraph) },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

const escapeXml = (value: string) =>
  value.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * The XML sitemap: every indexable page's canonical URL. No <lastmod>: the
 * site has no reliable per-page modified date, and a made-up one is worse
 * than none.
 */
export function sitemapXml() {
  const urls = seoPages
    .map((page) => `  <url>\n    <loc>${escapeXml(canonicalUrl(page.path))}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
