import Link from "next/link";
import { Search, SearchX } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CATEGORIES, PAGE_SIZE, categoryBySlug, directoryHref, getPublicReference, listOpportunities, type DirectoryFilters,
} from "@/features/opportunities";
import { cn } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Read directory filters from the query string. */
export function parseDirectorySearch(sp: SP): DirectoryFilters & { status: "open" | "all"; page: number } {
  const category = categoryBySlug(one(sp.category))?.slug;
  const country = /^[A-Z]{2}$/.test(one(sp.country)) ? one(sp.country) : undefined;
  const q = one(sp.q).trim().slice(0, 100) || undefined;
  const status = one(sp.status) === "all" ? "all" : "open";
  const page = Math.max(1, Math.min(Number.parseInt(one(sp.page), 10) || 1, 500));
  return { category, country, q, status, page };
}

export function DirectorySkeleton() {
  return (
    <div className="container-page space-y-6 pb-20">
      <Skeleton className="h-40 w-full rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64 rounded-3xl" />)}
      </div>
    </div>
  );
}

/** The opportunities directory: heading, filters, results and country links. Used by every directory page. */
export async function Directory({ query, intro }: { query: DirectoryFilters & { status: "open" | "all"; page: number }; intro?: string }) {
  const [{ items, total }, reference] = await Promise.all([listOpportunities(query), getPublicReference()]);
  const category = categoryBySlug(query.category);
  const countryName = (iso2: string) => reference.countries.find((c) => c.iso2 === iso2)?.name;
  const country = query.country ? countryName(query.country) : undefined;
  const href = (patch: Partial<DirectoryFilters>) => directoryHref({ ...query, ...patch }, countryName);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(query.category || query.country || query.q || query.status === "all");

  const title = `${category ? category.label : "Funding opportunities"}${country ? ` for startups in ${country}` : " for African startups"}`;
  const founderCountries = reference.founderCountries;

  return (
    <>
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap gap-1.5">
            <li><Link href="/" className="hover:text-foreground hover:underline">Home</Link> /</li>
            {filtered || query.page > 1 ? (
              <>
                <li><Link href="/opportunities" className="hover:text-foreground hover:underline">Opportunities</Link> /</li>
                <li aria-current="page">{category?.label ?? country ?? "Results"}</li>
              </>
            ) : (
              <li aria-current="page">Opportunities</li>
            )}
          </ol>
        </nav>
        <Eyebrow className="mt-6">Directory</Eyebrow>
        <h1 className="mt-3 max-w-4xl text-h1 font-semibold text-balance">{title}</h1>
        <p className="mt-4 max-w-2xl text-lead text-muted-foreground">
          {intro ?? category?.blurb ?? "Every listing is compared with the funder's official page, and anything a person hasn't reviewed yet is labelled. Closed calls are hidden unless you ask for them."}
        </p>

        {/* A plain GET form: works without JavaScript and every view has a shareable link. */}
        <form action="/opportunities" method="get" className="mt-8 grid gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-3 sm:grid-cols-[1fr_14rem_auto] sm:p-4">
          {query.category && <input type="hidden" name="category" value={query.category} />}
          {query.status === "all" && <input type="hidden" name="status" value="all" />}
          <label className="relative">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              name="q" type="search" defaultValue={query.q ?? ""} maxLength={100} placeholder="Search by name, sector or keyword"
              className="h-12 w-full rounded-full border border-white/12 bg-background pr-4 pl-11 text-[0.9375rem] placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-primary/50 focus-visible:outline-none"
            />
          </label>
          <label>
            <span className="sr-only">Where your startup is based</span>
            <select
              name="country" defaultValue={query.country ?? ""}
              className="h-12 w-full rounded-full border border-white/12 bg-background px-4 text-[0.9375rem] focus-visible:ring-3 focus-visible:ring-primary/50 focus-visible:outline-none"
            >
              <option value="">Any country</option>
              {founderCountries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}
            </select>
          </label>
          <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-12")}>Search</button>
        </form>

        <div className="mt-5 -mx-5 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="flex w-max gap-2" aria-label="Kinds of funding">
            <li><Chip href={href({ category: undefined, page: 1 })} active={!query.category}>All</Chip></li>
            {CATEGORIES.map((c) => (
              <li key={c.slug}><Chip href={href({ category: c.slug, page: 1 })} active={query.category === c.slug}>{c.label}</Chip></li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p role="status">
            {total.toLocaleString("en-GB")} {total === 1 ? "listing" : "listings"}{query.status === "open" ? " open or upcoming" : ""}
            {query.q ? <> matching &ldquo;{query.q}&rdquo;</> : null}
          </p>
          <div className="flex gap-4">
            <Link href={href({ status: query.status === "all" ? "open" : "all", page: 1 })} className="underline underline-offset-4 hover:text-foreground">
              {query.status === "all" ? "Hide closed calls" : "Include closed calls"}
            </Link>
            {filtered && <Link href="/opportunities" className="underline underline-offset-4 hover:text-foreground">Clear filters</Link>}
          </div>
        </div>
      </div>

      <div className="light panel mx-2 mt-6 py-10 sm:mx-3 sm:py-12">
        <div className="container-page">
          {items.length === 0 ? (
            <div className="mx-auto max-w-md py-16 text-center">
              <SearchX className="mx-auto size-10 text-muted-foreground" aria-hidden />
              <h2 className="mt-4 text-h3 font-semibold">{filtered ? "Nothing matches these filters yet" : "The first listings are on their way"}</h2>
              <p className="mt-2 text-muted-foreground">
                {filtered
                  ? "Try another country or kind of funding, or include closed calls."
                  : "We compare every listing with the funder's official page before it appears here. New ones are added every week."}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                {filtered && <Link href="/opportunities" className={buttonVariants({ variant: "outline" })}>Clear filters</Link>}
                <Link href="/start" className={buttonVariants()}>Get matched</Link>
              </div>
            </div>
          ) : (
            <>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((o) => <li key={o.id} className="flex"><OpportunityCard o={o} className="w-full" /></li>)}
              </ul>
              {pages > 1 && (
                <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-3 text-sm">
                  {query.page > 1 && <Link href={href({ page: query.page - 1 })} className={buttonVariants({ variant: "outline" })}>Previous</Link>}
                  <span className="text-muted-foreground">Page {query.page} of {pages}</span>
                  {query.page < pages && <Link href={href({ page: query.page + 1 })} className={buttonVariants({ variant: "outline" })}>Next</Link>}
                </nav>
              )}
              <p className="mt-10 text-center text-xs text-muted-foreground">
                Names and logos belong to their owners. We are an independent guide, not the funders. Always confirm details on the official page.
              </p>
            </>
          )}
        </div>
      </div>

    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-10 items-center rounded-full border px-4 text-sm whitespace-nowrap transition-colors",
        active ? "border-transparent bg-white text-navy" : "border-white/15 text-foreground/85 hover:bg-white/8 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
