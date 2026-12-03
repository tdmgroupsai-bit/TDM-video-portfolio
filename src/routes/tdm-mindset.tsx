import { createFileRoute } from "@tanstack/react-router";

import { MindsetPage } from "@/components/site/mindset-page";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/tdm-mindset")({
  head: () => seoHead("/tdm-mindset"),
  component: TdmMindset,
});

function TdmMindset() {
  return (
    <SiteShell>
      <MindsetPage />
    </SiteShell>
  );
}
