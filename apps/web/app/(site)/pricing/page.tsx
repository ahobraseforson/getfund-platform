import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Check, Minus } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { PlanCards } from "@/components/site/plans";
import { getPublicSettings } from "@/features/settings";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free. Pro is GHS 99 a month or GHS 990 a year, with unlimited AI matches, reminders and AI application drafts.",
};

type Cell = boolean | string;
const ROWS: { group: string; rows: [string, Cell, Cell][] }[] = [
  {
    group: "Find",
    rows: [
      ["Browse and search verified listings", true, true],
      ["Filters", "Type and country", "All: amount, deadline, stage, sector, equity-free, region"],
      ["AI funding matches", "5 a month", "Unlimited (fair use)"],
      ["Eligibility check", "Country, region and stage", "Every requirement, with the funder's words"],
    ],
  },
  {
    group: "Keep up",
    rows: [
      ["Saved opportunities", "Up to 10", "Up to 200"],
      ["Application tracking", "Simple list", "Board, calendar, notes and priority"],
      ["Deadline reminders by email", false, true],
      ["Calendar feed (ICS)", false, true],
    ],
  },
  {
    group: "Apply",
    rows: [
      ["AI application drafts", false, "100 a month"],
      ["You review and submit yourself", true, true],
    ],
  },
];

function Value({ v }: { v: Cell }) {
  if (v === true) return <Check className="mx-auto size-5 text-success" aria-label="Included" />;
  if (v === false) return <Minus className="mx-auto size-5 text-muted-foreground" aria-label="Not included" />;
  return <span>{v}</span>;
}

export default function PricingPage() {
  return (
    <div className="pt-32 sm:pt-36">
      <div className="container-page">
        <Eyebrow>Pricing</Eyebrow>
        <h1 className="mt-3 max-w-3xl text-h1 font-semibold text-balance">Simple plans, priced in cedis.</h1>
        <p className="mt-4 max-w-2xl text-lead text-muted-foreground">
          Start free and see what you qualify for. Upgrade when you&apos;re applying to several programmes at once.
        </p>
      </div>
      <div className="light panel mx-2 mt-10 py-12 sm:mx-3 sm:py-16">
        <div className="container-page space-y-16">
          <Suspense fallback={<PlanCards billingEnabled={false} />}>
            <Cards />
          </Suspense>

          <section id="compare" aria-labelledby="compare-title">
            <h2 id="compare-title" className="text-h2 font-semibold">Compare plans</h2>
            <div className="mt-6 overflow-x-auto rounded-3xl border border-border bg-card">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-5 py-4 font-medium text-muted-foreground">Feature</th>
                    <th className="w-[28%] px-5 py-4 text-center font-semibold">Free</th>
                    <th className="w-[32%] px-5 py-4 text-center font-semibold">Pro</th>
                  </tr>
                </thead>
                {ROWS.map((g) => (
                  <tbody key={g.group} className="divide-y divide-border">
                    <tr><th colSpan={3} scope="colgroup" className="bg-muted/60 px-5 py-2.5 text-left eyebrow">{g.group}</th></tr>
                    {g.rows.map(([label, free, pro]) => (
                      <tr key={label}>
                        <th scope="row" className="px-5 py-3.5 text-left font-normal">{label}</th>
                        <td className="px-5 py-3.5 text-center"><Value v={free} /></td>
                        <td className="px-5 py-3.5 text-center"><Value v={pro} /></td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Prices include no hidden fees. We never take a cut of funding you win or raise. Questions? See the <Link href="/#faq" className="underline underline-offset-4">FAQ</Link>.
            </p>
          </section>
        </div>
      </div>
      <div className="h-2" />
    </div>
  );
}

async function Cards() {
  const settings = await getPublicSettings();
  return <PlanCards billingEnabled={settings["billing.enabled"]} />;
}
