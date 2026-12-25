import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ExpirationPill, NotConfirmed, VerificationPill } from "@/components/brand/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How it works",
  description: "From your startup's website to a strong application: how we match you to funding, check every listing, and help you apply on time.",
  alternates: { canonical: "/how-it-works" },
};

const STEPS: { title: string; text: string; points: string[]; soon?: boolean }[] = [
  {
    title: "Tell us about your startup",
    text: "Share your website, or describe your idea if you don't have one yet. We read what's there and ask only for what's missing.",
    points: ["Country, stage, sector and team", "You confirm every fact before we use it", "Change your answers any time"],
    soon: true,
  },
  {
    title: "See what you qualify for",
    text: "We compare your details with each listing's requirements and rank the opportunities that fit.",
    points: ["A clear reason for every match", "Each requirement checked, in the funder's own words", "Things you don't meet yet, so you can plan"],
    soon: true,
  },
  {
    title: "Save and track",
    text: "Keep a shortlist and follow each application from idea to submitted.",
    points: ["Saved list with deadlines in one place", "Board and calendar views on Pro", "Email reminders before deadlines on Pro"],
    soon: true,
  },
  {
    title: "Write and submit",
    text: "Draft answers with AI help on Pro, built only from the facts you approved. Then submit on the funder's own site.",
    points: ["Word and character limits shown as you write", "Warnings when a draft states a number you haven't confirmed", "You always review and press submit yourself"],
    soon: true,
  },
];

const DO = [
  "Compare every listing with the official page",
  "Label anything a person hasn't reviewed or confirmed yet",
  "Link to the funder's own application page",
  "Keep your startup's details private",
];
const DONT = [
  "Submit applications for you",
  "Take a cut of what you win or raise",
  "Let funders pay for a better ranking",
  "Sell or share your data with funders",
];

export default function HowItWorksPage() {
  return (
    <div className="pt-32 sm:pt-36">
      <div className="container-page pb-14">
        <Eyebrow>How it works</Eyebrow>
        <h1 className="mt-3 max-w-3xl text-h1 font-semibold text-balance">From your link to a strong application.</h1>
        <p className="mt-4 max-w-2xl text-lead text-muted-foreground">
          The directory is open to everyone today. Personal matching, tracking and drafting are rolling out over the coming weeks.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/opportunities" className={buttonVariants({ size: "lg" })}>Browse opportunities</Link>
          <Link href="/start" className={buttonVariants({ size: "lg", variant: "outline" })}>Get matched</Link>
        </div>
      </div>

      <div className="light panel mx-2 py-14 sm:mx-3 sm:py-20">
        <div className="container-page">
          <ol className="relative space-y-6 before:absolute before:top-6 before:bottom-6 before:left-5 before:w-px before:bg-border sm:space-y-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative grid gap-4 pl-16 sm:grid-cols-[1fr_1.1fr] sm:gap-10">
                <span className="absolute top-0 left-0 inline-flex size-10 items-center justify-center rounded-full border border-border bg-card font-mono text-sm text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h2 className="flex flex-wrap items-center gap-3 text-h2 font-semibold">
                    {s.title}
                    {s.soon && <span className="rounded-full bg-info-soft px-2.5 py-0.5 font-sans text-xs font-medium text-info">Rolling out soon</span>}
                  </h2>
                  <p className="mt-2 text-muted-foreground">{s.text}</p>
                </div>
                <ul className="space-y-2.5 rounded-3xl border border-border bg-card p-5 text-sm sm:p-6">
                  {s.points.map((p) => (
                    <li key={p} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <section aria-labelledby="labels" className="container-page py-16 sm:py-20">
        <Eyebrow>Reading a listing</Eyebrow>
        <h2 id="labels" className="mt-3 text-h2 font-semibold">What the labels mean.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="light rounded-3xl bg-card p-6 text-foreground">
            <h3 className="font-heading text-[1.0625rem] font-semibold">How well it&apos;s checked</h3>
            <dl className="mt-4 space-y-4 text-sm">
              <Label term={<VerificationPill status="verified" />}>A person confirmed the details against the official page. The date shows when.</Label>
              <Label term={<VerificationPill status="partially_verified" reviewedByPerson={false} />}>Our AI research compared it with the official page and confirmed the source, deadline and link. A person hasn&apos;t reviewed it yet.</Label>
              <Label term={<VerificationPill status="partially_verified" />}>Source, deadline and link are confirmed, but some details aren&apos;t yet. Those are marked on the page.</Label>
              <Label term={<VerificationPill status="needs_reverification" />}>It was checked before and is due for another look. Confirm on the official page.</Label>
              <Label term={<NotConfirmed />}>This one detail hasn&apos;t been confirmed by our team yet.</Label>
            </dl>
          </div>
          <div className="light rounded-3xl bg-card p-6 text-foreground">
            <h3 className="font-heading text-[1.0625rem] font-semibold">Can you still apply</h3>
            <dl className="mt-4 space-y-4 text-sm">
              <Label term={<ExpirationPill status="open" />}>Accepting applications now.</Label>
              <Label term={<ExpirationPill status="closing_soon" />}>The deadline is close. Start now if it fits.</Label>
              <Label term={<ExpirationPill status="expired" />}>This round has ended. Useful for planning the next one.</Label>
              <Label term={<ExpirationPill status="unknown" />}>The funder hasn&apos;t published dates we can confirm.</Label>
            </dl>
          </div>
        </div>
      </section>

      <section aria-labelledby="promises" className="container-page pb-20">
        <h2 id="promises" className="text-h2 font-semibold">Our promises.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <PromiseList title="We do" items={DO} good />
          <PromiseList title="We don't" items={DONT} />
        </div>
        <div className="mt-12 flex flex-wrap items-center gap-4">
          <Link href="/pricing" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">See plans <ArrowRight className="size-4" aria-hidden /></Link>
          <Link href="/faq" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">Read the questions <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </section>
    </div>
  );
}

function Label({ term, children }: { term: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt>{term}</dt>
      <dd className="text-muted-foreground">{children}</dd>
    </div>
  );
}

function PromiseList({ title, items, good }: { title: string; items: string[]; good?: boolean }) {
  const Icon = good ? Check : X;
  return (
    <div className={cn("rounded-3xl border p-6", good ? "border-primary/30 bg-primary/[0.06]" : "border-white/10 bg-white/[0.03]")}>
      <h3 className="font-heading text-[1.0625rem] font-semibold">{title}</h3>
      <ul className="mt-4 space-y-3 text-sm">
        {items.map((t) => (
          <li key={t} className="flex gap-3">
            <Icon className={cn("mt-0.5 size-4 shrink-0", good ? "text-primary" : "text-muted-foreground")} aria-hidden />{t}
          </li>
        ))}
      </ul>
    </div>
  );
}
