import { createFileRoute } from "@tanstack/react-router";

import { ErpPage } from "@/components/site/service-pages";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/erp")({
  head: () => seoHead("/erp"),
  component: Page,
});

function Page() {
  return (
    <SiteShell>
      <ErpPage />
    </SiteShell>
  );
}
