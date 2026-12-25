import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight, BadgeCheck, CircleAlert, ExternalLink, Quote, ShieldCheck, Sparkles } from "lucide-react";
import { brand, type ExpirationStatus, type VerificationStatus } from "@tvn/shared";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ExpirationPill, NotConfirmed, VerificationPill } from "@/components/brand/status-pill";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { ReportForm } from "@/components/site/report-form";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  STAGE_LABELS, TYPE_LABELS, categoryOfType, confirmedFields, formatAmount, formatDate, formatDeadline, getOpportunityBySlug,
  getPublicReference, humanize, jsonLd, listRelated, reportOpportunity, type OpportunityDetail, type PublicReference,
} from "@/features/opportunities";
import { clientEnv } from "@/lib/env";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/opportunities/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const o = await getOpportunityBySlug(slug);
  if (!o) return { title: "Opportunity not found" };
  const org = o.organizations?.name;
  return {
    title: `${o.title}${org ? ` · ${org}` : ""}`,
    description: o.summary ?? `${TYPE_LABELS[o.type as keyof typeof TYPE_LABELS]} for startups. Deadline, amount and eligibility, checked against the official source.`,
    alternates: { canonical: `/opportunities/${o.slug}` },
  };
}

export default function OpportunityPage({ params }: PageProps<"/opportunities/[slug]">) {
  return (
    <div className="pt-32 sm:pt-36">
      <Suspense fallback={<div className="container-page space-y-6 pb-20"><Skeleton className="h-48 w-full rounded-3xl" /><Skeleton className="h-96 w-full rounded-3xl" /></div>}>
        <Opportunity params={params} />
      </Suspense>
    </div>
  );
}

async function Opportunity({ params }: Pick<PageProps<"/opportunities/[slug]">, "params">) {
  const { slug } = await params;
  const [o, reference] = await Promise.all([getOpportunityBySlug(slug), getPublicReference()]);
  if (!o) notFound();
  const related = await listRelated(o.id, o.type);
  const confirmed = confirmedFields(o.verified_checks);
  const category = categoryOfType(o.type);
  const typeLabel = TYPE_LABELS[o.type as keyof typeof TYPE_LABELS] ?? "Opportunity";
  const applyHref = o.apply_url ?? o.official_url;
  const site = clientEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Opportunities", item: `${site}/opportunities` },
        ...(category ? [{ "@type": "ListItem", position: 2, name: category.label, item: `${site}/opportunities/type/${category.slug}` }] : []),
        { "@type": "ListItem", position: category ? 3 : 2, name: o.title, item: `${site}/opportunities/${o.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": o.type === "grant" ? "MonetaryGrant" : "WebPage",
      name: o.title,
      ...(o.summary ? { description: o.summary } : {}),
      url: `${site}/opportunities/${o.slug}`,
      ...(o.organizations?.name ? { funder: { "@type": "Organization", name: o.organizations.name, ...(o.organizations.website ? { url: o.organizations.website } : {}) } } : {}),
      ...(o.type === "grant" && o.amount_max && o.currency ? { amount: { "@type": "MonetaryAmount", currency: o.currency, value: Number(o.amount_max) } } : {}),
      ...(o.updated_at ? { dateModified: o.updated_at } : {}),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />

      <div className="container-page">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap gap-1.5">
            <li><Link href="/opportunities" className="hover:text-foreground hover:underline">Opportunities</Link> /</li>
            {category && <li><Link href={`/opportunities/type/${category.slug}`} className="hover:text-foreground hover:underline">{category.label}</Link> /</li>}
            <li aria-current="page" className="line-clamp-1 max-w-[16rem] text-foreground/80">{o.title}</li>
          </ol>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_22rem]">
          <header>
            <Eyebrow>{typeLabel}</Eyebrow>
            <h1 className="mt-3 text-h1 font-semibold text-balance">{o.title}</h1>
            {o.organizations?.name && (
              <p className="mt-3 text-lead text-muted-foreground">
                by {o.organizations.website
                  ? <a href={o.organizations.website} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">{o.organizations.name}</a>
                  : o.organizations.name}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <ExpirationPill status={o.expiration_status as ExpirationStatus} />
              <VerificationPill status={o.verification_status as VerificationStatus} verifiedAt={o.last_verified_at ? new Date(o.last_verified_at) : null} reviewedByPerson={o.reviewed_by_person} />
            </div>
            {o.summary && (
              <p className="mt-6 max-w-3xl text-lead text-foreground/90">
                {o.summary}
                {o.summary_is_ai && <span className="mt-2 block text-xs text-muted-foreground">{o.reviewed_by_person ? "Summary drafted with AI and reviewed by our team." : "Summary drafted with AI."}</span>}
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              {applyHref && o.expiration_status !== "expired" && (
                <a href={applyHref} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "lg" })}>
                  {o.apply_url ? "Apply on the official site" : "Go to the official page"} <ArrowUpRight data-icon="inline-end" aria-hidden />
                </a>
              )}
              {o.official_url && o.official_url !== applyHref && (
                <a href={o.official_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "lg", variant: "outline" })}>
                  Official page <ExternalLink data-icon="inline-end" aria-hidden />
                </a>
              )}
            </div>
          </header>

          {/* Right column: fit card (matching arrives with onboarding). */}
          <aside className="h-fit rounded-3xl border border-primary/30 bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklch,var(--brand-green),transparent_80%),transparent_60%)] bg-navy p-6 lg:sticky lg:top-28">
            <Sparkles className="size-5 text-primary" aria-hidden />
            <h2 className="mt-3 text-h3 font-semibold">Is this a fit for you?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Share your startup&apos;s website and we&apos;ll check every requirement against your details.</p>
            <Link href={`/start?for=${o.slug}`} className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full")}>See your fit</Link>
            <p className="mt-3 text-center text-xs text-muted-foreground">Free · no card needed</p>
          </aside>
        </div>
      </div>

      <div className="light panel mx-2 mt-12 py-12 sm:mx-3 sm:py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-10">
            <KeyFacts o={o} reference={reference} confirmed={confirmed} />
            <Requirements o={o} confirmed={confirmed.eligibility} />
          </div>
          <VerificationBox o={o} confirmed={confirmed} />
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-page py-16">
          <h2 className="text-h2 font-semibold">More {category ? category.label.toLowerCase() : "opportunities"} open now</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <li key={r.id} className="flex"><OpportunityCard o={r} className="w-full" /></li>)}
          </ul>
        </section>
      )}
      <div className="h-2" />
    </>
  );
}

function Fact({ label, children, unconfirmed }: { label: string; children: React.ReactNode; unconfirmed?: boolean }) {
  return (
    <div className="grid gap-1 border-b border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-[0.9375rem]">
        {children}
        {unconfirmed && <span className="ml-2 text-xs"><NotConfirmed /></span>}
      </dd>
    </div>
  );
}

const notStated = <span className="text-muted-foreground">Not stated</span>;

const APPLY_PATH_LABELS: Record<string, string> = {
  form: "Online form",
  account: "Create an account on their site, then apply",
  email: "By email",
  offline: "In person or at their office",
  outreach: "By invitation: they contact you",
  closed: "Not accepting applications",
};

function KeyFacts({ o, reference, confirmed }: { o: OpportunityDetail; reference: PublicReference; confirmed: ReturnType<typeof confirmedFields> }) {
  const amount = formatAmount(o.amount_min, o.amount_max, o.currency);
  const countryName = (c: string) => reference.countries.find((x) => x.iso2 === c)?.name ?? c;
  const regionName = (r: string) => reference.regions.find((x) => x.code === r)?.name ?? humanize(r);
  const sectorName = (s: string) => reference.sectors.find((x) => x.slug === s)?.name ?? humanize(s);
  const where = [...o.eligible_region_codes.map(regionName), ...o.eligible_country_iso2.map(countryName)];
  const location = o.format === "remote" ? "Online" : [o.city, o.country_iso2 ? countryName(o.country_iso2) : null].filter(Boolean).join(", ");

  return (
    <section aria-labelledby="facts">
      <h2 id="facts" className="text-h2 font-semibold">Key facts</h2>
      <dl className="mt-4 rounded-3xl border border-border bg-card px-6">
        <Fact label="Deadline" unconfirmed={Boolean(o.deadline) && !confirmed.deadline}>
          {o.deadline ? formatDeadline(o.deadline, o.deadline_tz) : o.is_rolling || o.window_status === "rolling" ? "Rolling: applications reviewed as they arrive" : "Not announced yet"}
          {o.opens_at && <span className="block text-sm text-muted-foreground">Opens {formatDate(o.opens_at, o.deadline_tz ?? undefined)}</span>}
        </Fact>
        <Fact label="Funding" unconfirmed={Boolean(amount) && !confirmed.amount}>
          {amount ?? notStated}
          {o.amount_kind !== "unknown" && <span className="block text-sm text-muted-foreground">{humanize(o.amount_kind)}{o.amount_note ? ` · ${o.amount_note}` : ""}</span>}
          {o.amount_kind === "unknown" && o.amount_note && <span className="block text-sm text-muted-foreground">{o.amount_note}</span>}
        </Fact>
        <Fact label="Equity">{o.equity_stated ? (Number(o.equity_percent) > 0 ? `${Number(o.equity_percent)}% equity` : "No equity taken") : notStated}</Fact>
        <Fact label="Application fee">{o.fee === "no" ? "Free to apply" : o.fee === "yes" ? "There is a fee" : notStated}</Fact>
        <Fact label="Who can apply from" unconfirmed={where.length > 0 && !confirmed.geography}>
          {where.length ? where.join(", ") : <span className="text-muted-foreground">No location limit stated</span>}
        </Fact>
        <Fact label="Stages">{o.stages.length ? o.stages.map((s) => STAGE_LABELS[s as keyof typeof STAGE_LABELS] ?? s).join(", ") : <span className="text-muted-foreground">Any stage</span>}</Fact>
        <Fact label="Sectors">{o.sector_slugs.length ? o.sector_slugs.map(sectorName).join(", ") : <span className="text-muted-foreground">Any sector</span>}</Fact>
        <Fact label="Format">{o.format === "unknown" ? notStated : `${humanize(o.format)}${location && o.format !== "remote" ? ` · ${location}` : ""}`}</Fact>
        <Fact label="How to apply" unconfirmed={Boolean(o.apply_url) && !confirmed.applyUrl}>
          {APPLY_PATH_LABELS[o.apply_path] ?? notStated}
          {o.apply_url && (
            <a href={o.apply_url} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-sm text-success underline underline-offset-4">{o.apply_url}</a>
          )}
        </Fact>
      </dl>
    </section>
  );
}

function Requirements({ o, confirmed }: { o: OpportunityDetail; confirmed: boolean }) {
  return (
    <section aria-labelledby="eligibility">
      <h2 id="eligibility" className="flex flex-wrap items-center gap-3 text-h2 font-semibold">
        Who can apply
        {o.eligibility_requirements.length > 0 && !confirmed && <span className="text-sm font-normal"><NotConfirmed /></span>}
      </h2>
      {o.eligibility_requirements.length === 0 ? (
        <p className="mt-4 text-muted-foreground">We haven&apos;t listed the requirements yet. Check the official page before you apply.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {o.eligibility_requirements.map((r, i) => (
            <li key={i} className="rounded-3xl border border-border bg-card p-5">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {typeof r.value === "string" ? r.value : JSON.stringify(r.value)}
                {!r.is_hard && <span className="rounded-full bg-info-soft px-2.5 py-0.5 text-xs font-normal text-info">Preferred, not required</span>}
              </p>
              {r.quote && (
                <blockquote className="mt-3 flex gap-2 border-l-2 border-primary pl-3 text-sm text-muted-foreground">
                  <Quote className="mt-0.5 size-3.5 shrink-0" aria-hidden /> <span>{r.quote}</span>
                </blockquote>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const CHECK_LABELS: [keyof ReturnType<typeof confirmedFields>, string][] = [
  ["source", "Official source"], ["deadline", "Deadline"], ["applyUrl", "Application link"],
  ["amount", "Funding amount"], ["eligibility", "Eligibility"], ["geography", "Where you can apply from"],
];

function VerificationBox({ o, confirmed }: { o: OpportunityDetail; confirmed: ReturnType<typeof confirmedFields> }) {
  const source = o.opportunity_sources.find((s) => s.is_primary)?.url ?? o.official_url;
  return (
    <aside className="h-fit space-y-5 rounded-3xl border border-border bg-card p-6 lg:sticky lg:top-28">
      <h2 className="flex items-center gap-2 font-heading text-[1.0625rem] font-semibold"><ShieldCheck className="size-5 text-success" aria-hidden /> How we checked this</h2>
      <p className="text-sm text-muted-foreground">
        {!o.reviewed_by_person
          ? `Our AI research compared this listing with the official page${o.last_verified_at ? ` on ${formatDate(o.last_verified_at)}` : ""}. A person hasn't reviewed it yet.`
          : o.last_verified_at ? `Last checked ${formatDate(o.last_verified_at)} against the official page.` : "Checked against the official page."}{" "}
        Things can change: confirm on the funder&apos;s site before you apply.
      </p>
      <ul className="space-y-2 text-sm">
        {CHECK_LABELS.map(([k, label]) => (
          <li key={k} className="flex items-center justify-between gap-3">
            {label}
            {confirmed[k]
              ? <span className="inline-flex items-center gap-1 text-success"><BadgeCheck className="size-4" aria-hidden /> {o.reviewed_by_person ? "Confirmed" : "AI-checked"}</span>
              : <span className="inline-flex items-center gap-1 text-warning"><CircleAlert className="size-4" aria-hidden /> Not confirmed</span>}
          </li>
        ))}
      </ul>
      {source && (
        <a href={source} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 truncate text-sm text-success underline underline-offset-4">
          <ExternalLink className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{source.replace(/^https?:\/\/(www\.)?/, "")}</span>
        </a>
      )}
      <div className="border-t border-border pt-5">
        <ReportForm opportunityId={o.id} action={reportOpportunity} />
      </div>
      <p className="text-xs text-muted-foreground">{brand.name} is an independent guide. We are not {o.organizations?.name ?? "the funder"}.</p>
    </aside>
  );
}
