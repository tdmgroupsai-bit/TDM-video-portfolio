import { createFileRoute } from "@tanstack/react-router";

import { AboutPage } from "@/components/site/about-page";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/about-us")({
  head: () => seoHead("/about-us"),
  component: About,
});

function About() {
  return (
    <SiteShell>
      <AboutPage />
    </SiteShell>
  );
}
