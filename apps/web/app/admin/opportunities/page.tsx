import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ExpirationPill, VerificationPill } from "@/components/brand/status-pill";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { countOpportunitiesByFilter, listOpportunities, type OpportunityListFilter } from "@/features/data-ops";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Opportunities" };

const FILTERS: { key: OpportunityListFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "drafts", label: "Drafts" },
  { key: "recheck", label: "To verify" },
  { key: "public", label: "Live" },
  { key: "blocked", label: "Blocked" },
  { key: "archived", label: "Archived" },
];

export default function OpportunitiesPage({ searchParams }: PageProps<"/admin/opportunities">) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Admin · Data</Eyebrow>
          <h1 className="mt-3 text-h2 font-semibold">Opportunities</h1>
          <p className="mt-2 text-muted-foreground">Add listings, confirm the six checks against the official source, then publish.</p>
        </div>
        <Link href="/admin/opportunities/new" className={buttonVariants()}>
          <Plus data-icon="inline-start" aria-hidden /> New opportunity
        </Link>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/opportunities">, "searchParams">) {
  await requireStaff("/admin/opportunities");
  const sp = await searchParams;
  const filter = (FILTERS.find((f) => f.key === sp.filter)?.key ?? "all") as OpportunityListFilter;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const [items, counts] = await Promise.all([listOpportunities(filter, q), countOpportunitiesByFilter()]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={{ pathname: "/admin/opportunities", query: { filter: f.key, ...(q ? { q } : {}) } }}
              aria-current={f.key === filter ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm",
                f.key === filter ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted",
                f.key === "blocked" && counts.blocked > 0 && f.key !== filter && "border-critical text-critical",
              )}
            >
              {f.label} <span className="tabular opacity-70">{counts[f.key]}</span>
            </Link>
          ))}
        </nav>
        <form role="search" className="flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <label htmlFor="q" className="sr-only">Search titles</label>
          <input id="q" name="q" defaultValue={q} placeholder="Search titles" className="h-9 w-56 rounded-xl border border-input bg-card px-3 text-sm" />
        </form>
      </div>

      {filter === "blocked" && (
        <p className="rounded-2xl bg-critical-soft px-4 py-3 text-sm text-critical">
          These are set to public, but a required check (source, deadline or apply link) changed, so visitors can&apos;t see them. Re-confirm to bring them back.
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border p-10 text-center">
          <p className="font-medium">{q || filter !== "all" ? "Nothing matches." : "No opportunities yet."}</p>
          <p className="mt-1 text-sm text-muted-foreground">Start with a funder&apos;s official page and create a draft.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
          {items.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/opportunities/${o.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 hover:bg-muted/60">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="truncate font-medium">{o.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {o.organizations?.name ?? "No funder set"} · {o.type.replace(/_/g, " ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground tabular">{o.verified_checks.length}/6 checks</span>
                  <VerificationPill status={o.verification_status} />
                  <ExpirationPill status={o.expiration_status} />
                  {o.archived_at ? <Badge variant="neutral">Archived</Badge>
                    : o.visibility === "public" && o.publish_ready ? <Badge variant="success">Live</Badge>
                    : o.visibility === "public" ? <Badge variant="critical">Blocked</Badge>
                    : <Badge variant="neutral">Draft</Badge>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
