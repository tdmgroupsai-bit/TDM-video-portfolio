import { createFileRoute } from "@tanstack/react-router";

import { AdsPage } from "@/components/site/service-pages";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/ads")({
  head: () => seoHead("/ads"),
  component: Page,
});

function Page() {
  return (
    <SiteShell>
      <AdsPage />
    </SiteShell>
  );
}
