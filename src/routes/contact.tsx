import { createFileRoute } from "@tanstack/react-router";

import { Contact } from "@/components/site/contact";
import { SiteShell } from "@/components/site/site-shell";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => seoHead("/contact"),
  component: ContactRoute,
});

function ContactRoute() {
  return (
    <SiteShell>
      {/* Clear the fixed nav; the section brings its own headline and form. */}
      <div id="top" className="pt-20 md:pt-28">
        <Contact titleAs="h1" />
      </div>
    </SiteShell>
  );
}
