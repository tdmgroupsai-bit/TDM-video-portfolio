import { createFileRoute } from "@tanstack/react-router";

import { SiteShell } from "@/components/site/site-shell";
import { MediaHousePage } from "@/components/site/work-pages";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/media-house")({
  // ?tab=<industry> opens the reels on that industry (e.g. from the home ring),
  // and &kind=<kind> narrows it to one of that industry's sub-categories.
  validateSearch: (search: Record<string, unknown>): { tab?: string; kind?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(typeof search["kind"] === "string" ? { kind: search["kind"] } : {}),
  }),
  head: () => seoHead("/media-house"),
  component: MediaHouse,
});

function MediaHouse() {
  return (
    <SiteShell>
      <MediaHousePage />
    </SiteShell>
  );
}
