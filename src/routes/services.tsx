import { createFileRoute } from "@tanstack/react-router";

import { ServicesPage } from "@/components/site/services-page";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/services")({
  head: () => seoHead("/services"),
  component: Services,
});

function Services() {
  return (
    <SiteShell>
      <ServicesPage />
    </SiteShell>
  );
}
