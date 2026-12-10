import { companyStats, formatStat } from "./company-stats";

const [sales] = companyStats;
const salesFigure = sales ? formatStat(sales) : "₹230 Cr+";

// Real answers only: no prices, timelines or guarantees we haven't confirmed.
export const faqs = [
  {
    question: "What does TDM Groups do?",
    answer: `We are one team for everything that turns attention into sales: MediaHouse brand films and reels, performance ads, websites, CRM, ERP, automation and AI agents. So far we have helped generate ${salesFigure} in sales for our clients.`,
  },
  {
    question: "Why one team instead of separate agencies?",
    answer:
      "Because your content, ads, website and CRM should work as one system. With a single team, nothing gets lost between vendors.",
  },
  {
    question: "Do you only work with big brands?",
    answer:
      "No. We work with founders, family businesses and growing companies, and every client gets the same attention.",
  },
  {
    question: "Which industries do you work with?",
    answer:
      "Real estate, architecture, healthcare, beauty, fitness, education, retail, trading and product brands, among others. You can see our films for each industry on the MediaHouse page.",
  },
  {
    question: "How much does it cost?",
    answer:
      "It depends on what your business needs, so we don’t sell fixed packages. Tell us your goals and we will share a plan and a quote before any work starts.",
  },
  {
    question: "How do we know it’s working?",
    answer:
      "You get clear goals at the start and honest reports throughout. Every rupee and every lead is tracked.",
  },
  {
    question: "How do I get started?",
    answer:
      "Fill in the form below or message us on WhatsApp. We start with a conversation about your market, audience and numbers, then share a plan before anything is built.",
  },
];
