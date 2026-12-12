import { createFileRoute } from "@tanstack/react-router";

import { Contact } from "@/components/site/contact";
import { FlockBand } from "@/components/site/flock-band";
import { Hero } from "@/components/site/hero";
import { HowWeWork } from "@/components/site/how-we-work";
import { Faq } from "@/components/site/faq";
import { faqs } from "@/components/site/faq-content";
import { FormatsRing } from "@/components/site/formats-ring";
import { Expertise, Services } from "@/components/site/services";
import { SiteShell } from "@/components/site/site-shell";
import { Testimonials } from "@/components/site/testimonials";
import { canonicalUrl, seoHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    seoHead("/", [
      // The FAQ section's questions, so search and AI answers can quote them.
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl("/")}#faq`,
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ]),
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
      <Faq />
      <Contact />
      <FlockBand />
    </SiteShell>
  );
}
