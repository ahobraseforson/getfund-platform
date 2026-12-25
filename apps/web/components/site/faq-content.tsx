import { brand } from "@tvn/shared";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

export type Faq = { q: string; a: string };

/** All public questions, grouped. Keep answers true to what ships today. */
export const FAQ_GROUPS: { id: string; title: string; items: Faq[] }[] = [
  {
    id: "basics",
    title: "The basics",
    items: [
      {
        q: `What does ${brand.name} do?`,
        a: "We collect grants, accelerators, competitions, fellowships, investors and loans open to African startups, check each one against the funder's official page, and show you the ones you can actually apply for, with the reasons and deadlines.",
      },
      {
        q: "Who is it for?",
        a: "Founders building startups in Africa, at any stage from idea to Series A. We're starting with Ghana, and the directory already includes regional and Africa-wide calls open to founders in other countries.",
      },
      {
        q: "Is everything available today?",
        a: "The verified directory is open to everyone now. Personal matching, application tracking, reminders and drafting help are being rolled out over the coming weeks. Pages for features that aren't ready say so plainly.",
      },
      {
        q: "Do you apply for me?",
        a: "No. We help you find, prepare and track applications, and Pro will draft answers from facts you approved. You review everything and submit it yourself on the funder's site.",
      },
    ],
  },
  {
    id: "listings",
    title: "Listings and verification",
    items: [
      {
        q: "Where does the information come from?",
        a: "Only from official sources: the funder's own website or call for applications. Every listing links to that page, shows when we last checked it, and marks any detail we haven't confirmed yet.",
      },
      {
        q: "What do you check before a listing goes live?",
        a: "We check six things against the official source: that the source is official, the funding amount, the deadline, the eligibility requirements, where applicants can be based, and the application link. The official source, deadline and application link must be confirmed before a listing goes live. Anything not yet confirmed is labelled on the page.",
      },
      {
        q: "Do you use AI?",
        a: "Yes, to find funders' pages, pull out the details and compare them with the official source. Listings our team hasn't reviewed yet carry an \"AI-checked · not yet reviewed\" label, and summaries written with AI are labelled too. Our team reviews them over time, and the label then changes to Verified.",
      },
      {
        q: "What happens when a call closes?",
        a: "We mark it as closed and hide it from the default view. You can still find closed calls by choosing \"Include closed calls\", which helps you prepare for the next round.",
      },
      {
        q: "I found a mistake. What should I do?",
        a: "Use \"Report wrong info\" on the listing. Tell us what's wrong and, if you can, where you saw the correct detail. Our team checks every report against the official page.",
      },
      {
        q: "Can funders pay to be listed or ranked higher?",
        a: "No. Funders don't pay to be listed, and listings aren't ranked by payment.",
      },
    ],
  },
  {
    id: "plans",
    title: "Plans and payment",
    items: [
      {
        q: "What's free?",
        a: "Browsing and searching the directory is free for everyone. A free account adds 5 AI matches a month, a basic eligibility check and up to 10 saved opportunities. Pro adds unlimited matches, full eligibility checks, reminders and AI drafting help.",
      },
      {
        q: "How much is Pro?",
        a: "GHS 99 a month, or GHS 990 a year (about two months free). Payments will open soon through Paystack. Until then you can use everything on the free plan.",
      },
      {
        q: "Do you take a cut of what I win or raise?",
        a: "Never. We earn from Pro subscriptions only.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy and trust",
    items: [
      {
        q: "Is my startup's information private?",
        a: "Yes. We use your details only to match and draft for you. We don't sell them or share them with funders, and you can ask us to delete your account at any time.",
      },
      {
        q: "Is this investment advice?",
        a: "No. We're an independent guide to funding opportunities, not a broker or an adviser. Always read the official call before you apply.",
      },
    ],
  },
];

export const ALL_FAQS = FAQ_GROUPS.flatMap((g) => g.items);

/** Accordion list in the dark style used on the home page and the FAQ page. */
export function FaqList({ items, defaultOpen, className }: { items: Faq[]; defaultOpen?: string; className?: string }) {
  return (
    <Accordion type="single" collapsible defaultValue={defaultOpen} className={cn("border-t border-white/12", className)}>
      {items.map((f) => (
        <AccordionItem key={f.q} value={f.q} className="border-b border-white/12">
          <AccordionTrigger className="py-6 text-left font-heading text-[1.125rem] font-semibold hover:no-underline sm:text-[1.25rem]">{f.q}</AccordionTrigger>
          <AccordionContent className="pb-6 text-[0.9875rem] leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
