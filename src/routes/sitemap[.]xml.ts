import { createFileRoute } from "@tanstack/react-router";

import { sitemapXml } from "@/lib/seo";

// /sitemap.xml, built from the page list in src/lib/seo.ts so it always
// matches the pages that are live and indexable.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () =>
        new Response(sitemapXml(), {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        }),
    },
  },
});
