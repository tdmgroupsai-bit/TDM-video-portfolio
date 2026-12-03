import { createFileRoute } from "@tanstack/react-router";

import { SiteShell } from "@/components/site/site-shell";
import { WebsitesPage } from "@/components/site/work-pages";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/websites")({
  head: () => seoHead("/websites"),
  component: Websites,
});

function Websites() {
  return (
    <SiteShell>
      <WebsitesPage />
    </SiteShell>
  );
}
