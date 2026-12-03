import { createFileRoute } from "@tanstack/react-router";

import { AiAgentsPage } from "@/components/site/service-pages";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/ai-agents")({
  head: () => seoHead("/ai-agents"),
  component: Page,
});

function Page() {
  return (
    <SiteShell>
      <AiAgentsPage />
    </SiteShell>
  );
}
