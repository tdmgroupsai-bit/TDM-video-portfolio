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

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TDM Groups — Digital marketing & technology company" },
      {
        name: "description",
        content:
          "TDM Groups is a digital marketing and technology company: performance ads, SEO, websites, CRM, automation and AI agents that turn attention into leads, sales and growth.",
      },
      { property: "og:title", content: "TDM Groups — Make attention mean something" },
      {
        property: "og:description",
        content:
          "Performance marketing, high-converting websites and smart automation for businesses that want real growth.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }),
      },
    ],
  }),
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
