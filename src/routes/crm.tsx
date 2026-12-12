import { createFileRoute } from "@tanstack/react-router";

import { CrmPage } from "@/components/site/service-pages";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/crm")({
  head: () => seoHead("/crm"),
  component: Page,
});

function Page() {
  return (
    <SiteShell>
      <CrmPage />
    </SiteShell>
  );
}
