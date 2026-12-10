import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ArrowUpRight, Plus } from "lucide-react";

import { faqs } from "./faq-content";
import { Reveal, RollText, SectionLabel } from "./primitives";
import { contactDetails } from "./service-links";

const whatsappHref = `https://wa.me/${contactDetails.whatsapp}?text=${encodeURIComponent("Hi TDM, I have a question.")}`;

/** Common questions (several can be open at once), beside a WhatsApp prompt for the rest. */
export function Faq() {
  return (
    <section id="faq" className="relative px-5 py-16 text-ink md:px-14 md:py-24 lg:px-20">
      <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <SectionLabel>FAQ</SectionLabel>
          <h2 className="text-teal-gradient mt-8 text-balance text-[clamp(2.25rem,10vw,3rem)] leading-[1.02] md:text-6xl lg:text-7xl">
            Questions, <span className="font-extrabold text-glow">answered</span>
          </h2>
          <p className="mt-6 max-w-md text-base font-medium leading-relaxed md:text-lg">
            Can’t find what you’re looking for? Message us and a real person from the team will
            reply.
          </p>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-hero-ink px-[22px] font-ui text-[15px] font-semibold text-white transition-colors hover:bg-hero-teal"
          >
            <RollText>Ask on WhatsApp</RollText>
            <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:rotate-45" />
          </a>
        </Reveal>

        <Reveal delay={120}>
          <AccordionPrimitive.Root
            type="multiple"
            defaultValue={["faq-0"]}
            className="border-t border-ink/15"
          >
            {faqs.map((faq, i) => (
              <AccordionPrimitive.Item
                key={faq.question}
                value={`faq-${i}`}
                className="border-b border-ink/15"
              >
                <AccordionPrimitive.Header>
                  <AccordionPrimitive.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-6 py-6 text-left font-display text-lg font-bold leading-snug transition-colors hover:text-deep-teal focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep-teal md:py-7 md:text-2xl">
                    {faq.question}
                    <span
                      aria-hidden="true"
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-ink/20 transition-colors duration-300 group-data-[state=open]:border-teal group-data-[state=open]:bg-teal"
                    >
                      <Plus className="size-4 transition-transform duration-300 group-data-[state=open]:rotate-45" />
                    </span>
                  </AccordionPrimitive.Trigger>
                </AccordionPrimitive.Header>
                <AccordionPrimitive.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                  <p className="max-w-2xl pb-7 pr-14 text-base leading-relaxed md:text-lg">
                    {faq.answer}
                  </p>
                </AccordionPrimitive.Content>
              </AccordionPrimitive.Item>
            ))}
          </AccordionPrimitive.Root>
        </Reveal>
      </div>
    </section>
  );
}
