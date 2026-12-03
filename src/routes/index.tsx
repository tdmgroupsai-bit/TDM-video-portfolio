import { createFileRoute } from "@tanstack/react-router";

import { Contact } from "@/components/site/contact";
import { FlockBand } from "@/components/site/flock-band";
import { Hero } from "@/components/site/hero";
import { HowWeWork } from "@/components/site/how-we-work";
import { FormatsRing } from "@/components/site/formats-ring";
import { Expertise, Services } from "@/components/site/services";
import { SiteShell } from "@/components/site/site-shell";
import { Testimonials } from "@/components/site/testimonials";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seoHead("/"),
  component: Index,
});

function Index() {
  return (
    <SiteShell floating="whatsapp">
      <Hero />
      <Services />
      <HowWeWork />
      <FormatsRing />
      <Expertise />
      <Testimonials />
      <Contact />
      <FlockBand />
    </SiteShell>
  );
}
