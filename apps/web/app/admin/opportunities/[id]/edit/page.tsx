import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Eyebrow } from "@/components/brand/eyebrow";
import { OpportunityForm } from "@/components/admin/opportunity-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { COMMON_TIME_ZONES, getOpportunityForStaff, getReferenceData, saveOpportunity, utcToZonedLocal } from "@/features/data-ops";

export const metadata: Metadata = { title: "Edit opportunity" };

export default function EditOpportunityPage({ params }: PageProps<"/admin/opportunities/[id]/edit">) {
  return (
    <div className="max-w-4xl space-y-8">
      <Suspense fallback={<Skeleton className="h-[40rem] w-full rounded-3xl" />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(Number(v)));

async function EditForm({ params }: Pick<PageProps<"/admin/opportunities/[id]/edit">, "params">) {
  const { id } = await params;
  await requireStaff(`/admin/opportunities/${id}/edit`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [data, reference] = await Promise.all([getOpportunityForStaff(id), getReferenceData()]);
  if (!data) notFound();
  const o = data.opportunity;
  const tz = o.deadline_tz ?? "Africa/Accra";

  return (
    <>
      <div>
        <Link href={`/admin/opportunities/${id}`} className="text-sm underline underline-offset-4">← Back to verification</Link>
        <Eyebrow className="mt-4">Edit listing</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">{o.title}</h1>
        {o.verified_checks.length > 0 && (
          <p className="mt-3 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">
            {o.verified_checks.length} of 6 checks are confirmed. Changing a value un-confirms the check that covers it
            {o.visibility === "public" ? ", and changing the link or deadline hides the listing until it is re-confirmed" : ""}.
          </p>
        )}
      </div>
      <OpportunityForm
        action={saveOpportunity}
        reference={reference}
        timeZones={COMMON_TIME_ZONES}
        defaults={{
          id: o.id,
          title: o.title,
          type: o.type,
          organization_id: o.organization_id,
          summary: o.summary,
          official_url: o.official_url,
          apply_url: o.apply_url,
          apply_path: o.apply_path,
          window_status: o.window_status,
          is_rolling: o.is_rolling,
          opens_local: utcToZonedLocal(o.opens_at, tz),
          deadline_local: utcToZonedLocal(o.deadline, tz),
          deadline_tz: tz,
          amount_min: str(o.amount_min),
          amount_max: str(o.amount_max),
          currency: o.currency,
          amount_kind: o.amount_kind,
          amount_note: o.amount_note,
          equity_percent: str(o.equity_percent),
          equity_stated: o.equity_stated,
          fee: o.fee,
          format: o.format,
          city: o.city,
          country_iso2: o.country_iso2,
          eligible_country_iso2: o.eligible_country_iso2,
          eligible_region_codes: o.eligible_region_codes,
          stages: o.stages,
          sector_slugs: o.sector_slugs,
        }}
      />
    </>
  );
}
