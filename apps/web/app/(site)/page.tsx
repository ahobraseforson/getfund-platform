import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight, CalendarClock, Check, FileCheck2, Globe2, Landmark, Link2, Lock, 
  ScrollText, ShieldCheck, Sparkles,
} from "lucide-react";
import { brand } from "@tvn/shared";
import { Eyebrow } from "@/components/brand/eyebrow";
import { UrlStartForm } from "@/components/brand/url-start-form";
import { ALL_FAQS, FaqList } from "@/components/site/faq-content";
import { FeatureCarousel } from "@/components/site/feature-carousel";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { PlanCards } from "@/components/site/plans";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES, getCatalogStats, listHighlights } from "@/features/opportunities";
import { getPublicSettings } from "@/features/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: `${brand.name}: verified funding for African founders` },
  description: brand.description,
};

const fmt = (n: number) => n.toLocaleString("en-GB");

export default function HomePage() {
  return (
    <>
      <Hero />
      <Catalog />
      <HowItWorks />
      <Verified />
      <Plans />
      <Faq />
      <FinalCta />
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// Hero
// ─────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-deep pt-36 pb-16 sm:pt-44 lg:pt-48">
      {/* Background: green glow, navy gradient, faint dot grid. Decorative only. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklch,var(--brand-green),transparent_78%),transparent_70%),radial-gradient(50%_60%_at_100%_100%,color-mix(in_oklch,var(--brand-green),transparent_88%),transparent_70%),linear-gradient(180deg,var(--brand-navy-deep),var(--brand-navy))]" />
      <div aria-hidden className="absolute inset-0 -z-10 opacity-[0.18] [background-image:radial-gradient(rgb(255_255_255/0.5)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)]" />

      <div className="container-page flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 font-mono text-eyebrow tracking-[0.14em] text-foreground/85 uppercase">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden /> For African founders
        </span>
        <h1 className="mt-6 max-w-4xl text-display font-semibold text-balance">
          Find funding you can <span className="text-primary">actually</span> apply for.
        </h1>
        <p className="mt-6 max-w-2xl text-lead text-muted-foreground text-pretty">
          Verified grants, accelerators and competitions for African startups.
        </p>
        <UrlStartForm id="hero-url" className="mt-9" buttonLabel="Get matched" placeholder="yourstartup.com" />
        <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          <Link href="/start?idea=1" className="text-foreground/85 underline underline-offset-4 hover:text-foreground">No website yet? Start with your idea</Link>
          <Link href="/opportunities" className="text-foreground/85 underline underline-offset-4 hover:text-foreground">Browse all opportunities</Link>
        </div>
      </div>

      {/* Curved card carousel: drag, swipe, arrows or pause. */}
      <div className="mt-14 overflow-hidden">
        <FeatureCarousel />
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
// Catalog (real numbers only)
// ─────────────────────────────────────────────────────────────

function Catalog() {
  return (
    <section id="catalog" className="light panel relative z-10 mx-2 -mt-6 py-[clamp(3.5rem,6vw,5.5rem)] sm:mx-3">
      <div className="container-page">
        <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-3xl" />}>
          <CatalogBody />
        </Suspense>
      </div>
    </section>
  );
}

async function CatalogBody() {
  const [stats, highlights] = await Promise.all([getCatalogStats(), listHighlights(6)]);
  const asOf = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Accra" }).format(new Date(stats.asOf));
  const building = stats.total < 10;

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div className="max-w-2xl">
          <Eyebrow>Directory</Eyebrow>
          <h2 className="mt-3 text-h1 font-semibold">Every kind of funding, in one place.</h2>
          <p className="mt-4 text-lead text-muted-foreground">
            From non-dilutive grants to accelerators and pitch competitions, sorted by what you can apply for today.
          </p>
        </div>
        {!building && (
          <div className="text-right">
            <p className="text-[clamp(3.5rem,2rem+6vw,7rem)] leading-none font-semibold tracking-tight text-success tabular-nums">{fmt(stats.total)}</p>
            <p className="mt-2 text-sm text-muted-foreground">verified listings · {fmt(stats.open)} open now</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">as of {asOf}</p>
          </div>
        )}
      </div>

      {building && (
        <p className="rounded-2xl bg-info-soft px-5 py-4 text-sm text-info">
          We&apos;re adding and checking the first listings now. Each one is compared with the funder&apos;s official page before it appears, so the
          directory grows week by week.
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const s = stats.byCategory[c.slug];
          const share = stats.total ? Math.max(4, Math.round((s.total / stats.total) * 100)) : 0;
          return (
            <li key={c.slug}>
              <Link href={`/opportunities/type/${c.slug}`} className="group flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-card transition-shadow hover:shadow-float">
                <h3 className="flex items-center justify-between text-h3 font-semibold">
                  {c.label}
                  <ArrowRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden />
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{c.blurb}</p>
                <div className="mt-auto pt-6">
                  {s.total > 0 ? (
                    <>
                      <p className="flex items-baseline gap-2"><span className="text-h1 font-semibold tabular-nums">{fmt(s.total)}</span><span className="text-sm text-muted-foreground">listed</span></p>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                      </div>
                      <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-xs font-medium text-success">
                        <span className="size-1.5 rounded-full bg-success" aria-hidden /> {fmt(s.open)} open for applications
                      </p>
                    </>
                  ) : (
                    <p className="text-sm font-medium text-muted-foreground">First listings coming soon</p>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {highlights.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-h2 font-semibold">Open now</h3>
            <Link href="/opportunities" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">
              See all opportunities <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((o) => <li key={o.id} className="flex"><OpportunityCard o={o} className="w-full" /></li>)}
          </ul>
          <p className="text-xs text-muted-foreground">Names and logos belong to their owners. We are an independent guide, not the funders.</p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// How it works
// ─────────────────────────────────────────────────────────────

function HowItWorks() {
  return (
    <section id="how" className="light panel mx-2 mt-2 scroll-mt-24 py-[clamp(3.5rem,6vw,5.5rem)] sm:mx-3">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 text-h1 font-semibold">From your link to a strong application.</h2>
            <p className="mt-4 text-lead text-muted-foreground">
              Tell us about your startup once. We show what you qualify for and why, keep track of every deadline, and help you
              write your answers. You always submit yourself.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/how-it-works" className={buttonVariants({ size: "lg", variant: "outline" })}>Full guide</Link>
            <Link href="/start" className={buttonVariants({ size: "lg", variant: "contrast" })}>Start now</Link>
          </div>
        </div>

        <ol className="mt-12 grid gap-4 lg:grid-cols-3">
          <Step n="01" title="Share your link" text="We read your website, then ask only for what's missing, like stage, country and team. You confirm every fact.">
            <div className="rounded-2xl bg-card p-5 shadow-card">
              <p className="eyebrow !text-[0.6875rem]">Your website</p>
              <p className="mt-3 flex items-center gap-2 rounded-xl border-2 border-foreground px-3 py-2.5 text-[0.9375rem]">
                <Link2 className="size-4 text-muted-foreground" aria-hidden /> yourstartup.com<span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-foreground" aria-hidden />
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {["Pre-seed", "Ghana", "Agritech", "2 founders"].map((t) => <span key={t} className="rounded-full bg-muted px-3 py-1">{t}</span>)}
              </div>
            </div>
          </Step>
          <Step n="02" title="See what you qualify for" text="Matches ranked by fit, each with the reason, the deadline and the funder's own words." highlight>
            <div className="rounded-2xl bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <p className="eyebrow !text-[0.6875rem]">Fits you</p>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-[0.6875rem] text-muted-foreground">Example</span>
              </div>
              <div className="mt-3 rounded-xl border border-primary/40 bg-success-soft p-3">
                <p className="flex items-center justify-between text-sm font-semibold"><span>Agritech grant</span><span className="text-success">Strong fit</span></p>
                <p className="mt-1 text-xs text-muted-foreground">Grant · closes in 21 days</p>
                <p className="mt-2 flex items-start gap-1.5 text-xs"><Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden /> &ldquo;Open to registered companies in West Africa&rdquo;</p>
              </div>
              {["Accelerator · rolling", "Competition · in 2 months"].map((t) => (
                <p key={t} className="mt-2 flex items-center justify-between rounded-xl border border-border px-3 py-2.5 text-sm text-muted-foreground">
                  {t} <Lock className="size-4" aria-hidden />
                </p>
              ))}
            </div>
          </Step>
          <Step n="03" title="Apply on time" text="Track every application, get reminders before deadlines and draft answers from the facts you approved.">
            <div className="rounded-2xl bg-card p-5 shadow-card">
              {[["Deadline", "Reminder set"], ["Eligibility", "All met"], ["Why now?", "Draft ready"]].map(([k, v]) => (
                <p key={k} className="mb-2 flex items-center justify-between rounded-xl border border-border px-3 py-2.5 text-sm">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="flex items-center gap-1.5 font-semibold">{v}<Check className="size-4 text-success" aria-hidden /></span>
                </p>
              ))}
              <p className="mt-3 flex justify-end">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-medium text-white">You press submit <ArrowRight className="size-4" aria-hidden /></span>
              </p>
            </div>
          </Step>
        </ol>
      </div>
    </section>
  );
}

function Step({ n, title, text, highlight, children }: { n: string; title: string; text: string; highlight?: boolean; children: React.ReactNode }) {
  return (
    <li className={cn("flex flex-col rounded-3xl border bg-card p-6", highlight ? "border-success/60 shadow-float" : "border-border")}>
      <span className={cn("inline-flex size-10 items-center justify-center rounded-full border font-mono text-sm", highlight ? "border-success text-success" : "border-border text-muted-foreground")}>{n}</span>
      <h3 className="mt-5 text-h3 font-semibold">{title}</h3>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <div className="mt-6 flex-1 rounded-2xl bg-muted/60 bg-[radial-gradient(rgb(11_27_58/0.08)_1px,transparent_1px)] [background-size:14px_14px] p-5">{children}</div>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────
// Verified (our difference)
// ─────────────────────────────────────────────────────────────

const CHECKS = [
  { icon: Landmark, title: "Official source", text: "The listing comes from the funder's own page, linked on every listing." },
  { icon: ScrollText, title: "Funding amount", text: "Amounts and currency match what the funder states." },
  { icon: CalendarClock, title: "Deadline", text: "Dates and time zone confirmed. Closed calls are marked as closed." },
  { icon: FileCheck2, title: "Eligibility", text: "Each requirement saved with the funder's exact words." },
  { icon: Globe2, title: "Who can apply from where", text: "Countries and regions confirmed, so you don't waste an application." },
  { icon: Link2, title: "Application link", text: "The real application page, not a guess." },
];

function Verified() {
  return (
    <section id="verified" className="scroll-mt-24 py-[clamp(4rem,8vw,7rem)]">
      <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <Eyebrow>How we verify</Eyebrow>
          <h2 className="mt-3 text-h1 font-semibold">Checked against the source, six ways.</h2>
          <p className="mt-4 text-lead text-muted-foreground">
            AI helps us find and read funders&apos; pages, and every listing is compared with the official source before it goes
            live. Listings a person hasn&apos;t reviewed yet are labelled &ldquo;AI-checked&rdquo;, and any detail that isn&apos;t
            confirmed is marked on the page.
          </p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm">
            <ShieldCheck className="size-4 text-primary" aria-hidden /> Spot something wrong? Every listing has a &ldquo;Report&rdquo; button.
          </p>
        </div>
        <ul className="grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2">
          {CHECKS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="bg-background p-6">
              <Icon className="size-5 text-primary" aria-hidden />
              <h3 className="mt-4 font-heading text-[1.0625rem] font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
// Plans
// ─────────────────────────────────────────────────────────────

function Plans() {
  return (
    <section id="pricing" className="light panel mx-2 scroll-mt-24 py-[clamp(3.5rem,6vw,5.5rem)] sm:mx-3">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <Eyebrow>Plans</Eyebrow>
            <h2 className="mt-3 text-h1 font-semibold">Start free. Go Pro when you&apos;re applying.</h2>
            <p className="mt-4 text-lead text-muted-foreground">Priced in cedis for founders in Ghana. No card needed to start.</p>
          </div>
          <Link href="/pricing" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">Compare plans <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="mt-12">
          <Suspense fallback={<PlanCards billingEnabled={false} />}>
            <PlansWithSettings />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function PlansWithSettings() {
  const settings = await getPublicSettings();
  return <PlanCards billingEnabled={settings["billing.enabled"]} />;
}

// ─────────────────────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────────────────────


// Indexes into ALL_FAQS: what we do, what works today, applying, sources, free plan, no cut, privacy.
const HOME_FAQ_PICKS = [0, 2, 3, 4, 10, 12, 13];
const HOME_FAQS = HOME_FAQ_PICKS.map((i) => ALL_FAQS[i]).filter((f) => f !== undefined);

function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 py-[clamp(4rem,8vw,7rem)]">
      <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <Eyebrow>Questions</Eyebrow>
          <h2 className="mt-3 text-h1 font-semibold">What founders ask us.</h2>
        </div>
        <div>
          <FaqList items={HOME_FAQS} defaultOpen={HOME_FAQS[0]?.q} />
          <Link href="/faq" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">
            All questions <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
// Final CTA
// ─────────────────────────────────────────────────────────────

function FinalCta() {
  return (
    <section className="pb-[clamp(4rem,8vw,7rem)]">
      <div className="container-page">
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-navy px-6 py-14 text-center sm:px-12">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_50%_120%,color-mix(in_oklch,var(--brand-green),transparent_70%),transparent_70%)]" />
          <Sparkles className="mx-auto size-6 text-primary" aria-hidden />
          <h2 className="mx-auto mt-4 max-w-2xl text-h1 font-semibold">Your next funding round starts with one link.</h2>
          <p className="mx-auto mt-4 max-w-xl text-lead text-muted-foreground">Share your website and see what you qualify for. Free, and it takes a few minutes.</p>
          <div className="mt-8 flex justify-center"><UrlStartForm id="cta-url" buttonLabel="Get matched" /></div>
        </div>
      </div>
    </section>
  );
}
