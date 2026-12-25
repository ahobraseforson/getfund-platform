import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/brand/eyebrow";
import { FAQ_GROUPS, FaqList } from "@/components/site/faq-content";
import { buttonVariants } from "@/components/ui/button";
import { jsonLd } from "@/features/opportunities";

export const metadata: Metadata = {
  title: "Questions",
  description: "How listings are found and checked, what's free, what Pro costs, and how we handle your startup's information.",
  alternates: { canonical: "/faq" },
};

const structured = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_GROUPS.flatMap((g) => g.items).map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function FaqPage() {
  return (
    <div className="pt-32 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <div className="container-page grid gap-12 pb-20 lg:grid-cols-[16rem_1fr]">
        <div>
          <Eyebrow>Questions</Eyebrow>
          <h1 className="mt-3 text-h1 font-semibold">What founders ask us.</h1>
          <nav aria-label="Topics" className="mt-8 hidden lg:sticky lg:top-28 lg:block">
            <ul className="space-y-2 text-sm">
              {FAQ_GROUPS.map((g) => (
                <li key={g.id}><a href={`#${g.id}`} className="text-muted-foreground hover:text-foreground">{g.title}</a></li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="space-y-14">
          {FAQ_GROUPS.map((g, i) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-28">
              <h2 id={`${g.id}-title`} className="mb-2 font-mono text-eyebrow tracking-[0.14em] text-primary uppercase">{g.title}</h2>
              <FaqList items={g.items} defaultOpen={i === 0 ? g.items[0]?.q : undefined} />
            </section>
          ))}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <h2 className="text-h3 font-semibold">Still have a question?</h2>
            <p className="mt-2 text-muted-foreground">Browse the directory, or tell us what&apos;s wrong on any listing with &ldquo;Report wrong info&rdquo;.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/opportunities" className={buttonVariants()}>Browse opportunities</Link>
              <Link href="/how-it-works" className={buttonVariants({ variant: "outline" })}>How it works</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
