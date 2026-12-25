import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { OpportunityForm } from "@/components/admin/opportunity-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { COMMON_TIME_ZONES, extractionToFormDefaults, getCandidate, getReferenceData, saveOpportunity } from "@/features/data-ops";

export const metadata: Metadata = { title: "New opportunity" };

export default function NewOpportunityPage({ searchParams }: PageProps<"/admin/opportunities/new">) {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <Link href="/admin/opportunities" className="text-sm underline underline-offset-4">← Opportunities</Link>
        <Eyebrow className="mt-4">New listing</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">New opportunity</h1>
        <p className="mt-2 text-muted-foreground">
          Copy facts from the funder&apos;s official page. You&apos;ll confirm each of the six checks on the next screen.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[40rem] w-full rounded-3xl" />}>
        <NewForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewForm({ searchParams }: Pick<PageProps<"/admin/opportunities/new">, "searchParams">) {
  await requireStaff("/admin/opportunities/new");
  const sp = await searchParams;
  const candidateParam = typeof sp.candidate === "string" && /^[0-9a-f-]{36}$/i.test(sp.candidate) ? sp.candidate : null;
  const [reference, candidate] = await Promise.all([getReferenceData(), candidateParam ? getCandidate(candidateParam) : null]);

  if (candidate?.extraction && candidate.status === "new") {
    const defaults = extractionToFormDefaults(
      candidate.extraction,
      {
        countries: reference.countries.map((c) => c.iso2),
        regions: reference.regions.map((r) => r.code),
        sectors: reference.sectors.map((s) => s.slug),
        currencies: reference.currencies.map((c) => c.code),
      },
      reference.organizations,
    );
    return (
      <div className="space-y-6">
        <p className="rounded-2xl bg-info-soft px-4 py-3 text-sm text-info" role="status">
          Filled in by AI from <Link href={`/admin/candidates/${candidate.id}`} className="underline underline-offset-4">this page</Link>.
          Check every field against the official page before saving. Rewrite the summary in your own words if needed.
        </p>
        <OpportunityForm action={saveOpportunity} reference={reference} timeZones={COMMON_TIME_ZONES} defaults={defaults} candidateId={candidate.id} />
      </div>
    );
  }
  return <OpportunityForm action={saveOpportunity} reference={reference} timeZones={COMMON_TIME_ZONES} />;
}
