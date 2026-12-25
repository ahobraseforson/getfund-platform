import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { listReports, resolveReport } from "@/features/data-ops";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Admin · Data</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Reports</h1>
        <p className="mt-2 text-muted-foreground">Problems founders flagged on live listings: wrong deadline, broken link, closed early.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-3xl" />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Reports({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  await requireStaff("/admin/reports");
  const view = (await searchParams).view === "closed" ? "closed" : "open";
  const reports = await listReports(view);

  return (
    <div className="space-y-4">
      <nav aria-label="Report status" className="flex gap-1.5">
        {(["open", "closed"] as const).map((v) => (
          <Link key={v} href={`/admin/reports?view=${v}`} aria-current={v === view ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1.5 text-sm", v === view ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
            {v === "open" ? "Open" : "Closed"}
          </Link>
        ))}
      </nav>
      {reports.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {view === "open" ? "No open reports. 🎉" : "No closed reports yet."}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
              <div className="min-w-0 flex-1 basis-80">
                {r.opportunities ? (
                  <Link href={`/admin/opportunities/${r.opportunities.id}`} className="font-medium underline underline-offset-4">{r.opportunities.title}</Link>
                ) : <span className="font-medium">Deleted listing</span>}
                <p className="mt-1 text-sm">{r.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Africa/Accra" })}
                  {view === "closed" && <> · <Badge variant={r.status === "resolved" ? "success" : "neutral"}>{r.status}</Badge></>}
                </p>
              </div>
              <div className="flex gap-2">
                {view === "open" ? (
                  <>
                    <StatusButton id={r.id} status="resolved" label="Fixed" />
                    <StatusButton id={r.id} status="rejected" label="Not a problem" variant="ghost" />
                  </>
                ) : <StatusButton id={r.id} status="open" label="Reopen" variant="ghost" />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatusButton({ id, status, label, variant = "outline" }: { id: string; status: string; label: string; variant?: "outline" | "ghost" }) {
  return (
    <ActionForm action={resolveReport} successMessage="Report updated">
      <input type="hidden" name="report_id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton variant={variant} size="sm">{label}</SubmitButton>
    </ActionForm>
  );
}
