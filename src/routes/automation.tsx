import { createFileRoute } from "@tanstack/react-router";

import { SiteShell } from "@/components/site/site-shell";
import { AutomationPage } from "@/components/site/work-pages";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/automation")({
  head: () => seoHead("/automation"),
  component: Automation,
});

function Automation() {
  return (
    <SiteShell>
      <AutomationPage />
    </SiteShell>
  );
}
