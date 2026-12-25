import Link from "next/link";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { getSettings } from "@/features/settings";
import { countOpenReports, countOpportunitiesByFilter } from "@/features/data-ops";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function AdminHome() {
  return (
    <Suspense fallback={<Skeleton className="h-60 w-full rounded-3xl" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const user = await requireStaff("/admin");
  const [settings, counts, openReports] = await Promise.all([getSettings(), countOpportunitiesByFilter(), countOpenReports()]);
  const supabase = await createSupabaseServerClient();
  const { data: audit } = (await supabase
    ?.from("audit_logs")
    .select("id, action, entity_id, diff, at")
    .order("at", { ascending: false })
    .limit(8)) ?? { data: null };

  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Admin</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Overview</h1>
        <p className="mt-2 text-muted-foreground">Signed in as {user.email} ({user.role}).</p>
      </div>

      <section aria-labelledby="work-h" className="space-y-3">
        <h2 id="work-h" className="text-h3 font-semibold">Data work</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <WorkCard href="/admin/opportunities?filter=public" label="Live listings" value={counts.public} />
          <WorkCard href="/admin/opportunities?filter=recheck" label="To verify" value={counts.recheck} tone={counts.recheck ? "warning" : undefined} />
          <WorkCard href="/admin/opportunities?filter=blocked" label="Blocked (public, needs re-check)" value={counts.blocked} tone={counts.blocked ? "critical" : undefined} />
          <WorkCard href="/admin/reports" label="Open reports" value={openReports} tone={openReports ? "warning" : undefined} />
        </div>
      </section>

      <h2 className="text-h3 font-semibold">Switches</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <StatusCard title="Pro checkout" on={settings["billing.enabled"]} detail={`Paystack ${settings["billing.paystack_mode"]} mode`} />
        <StatusCard title="USD prices" on={settings["billing.usd_enabled"]} detail="Off until settlement is confirmed" />
        <StatusCard title="Disposable email block" on={settings["signup.block_disposable_email"]} detail="Sign-up abuse protection" />
      </div>

      {user.role === "admin" && (
        <section aria-labelledby="audit-h" className="space-y-3">
          <h2 id="audit-h" className="text-h3 font-semibold">Recent admin changes</h2>
          {audit && audit.length > 0 ? (
            <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
              {audit.map((row) => (
                <li key={row.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
                  <span><span className="font-mono">{row.action}</span> · {row.entity_id}</span>
                  <span className="text-muted-foreground tabular">{new Date(row.at).toLocaleString("en-GB", { timeZone: "Africa/Accra" })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No changes yet. Changes to settings and roles appear here.</p>
          )}
          <p className="text-sm"><Link href="/admin/settings" className="underline underline-offset-4">Manage settings</Link></p>
        </section>
      )}
    </div>
  );
}

function StatusCard({ title, on, detail }: { title: string; on: boolean; detail: string }) {
  return (
    <Card className="rounded-3xl shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {title}
          <span className={on ? "rounded-full bg-success-soft px-2.5 py-0.5 text-xs text-success" : "rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"}>
            {on ? "On" : "Off"}
          </span>
        </CardTitle>
        <CardDescription>{detail}</CardDescription>
      </CardHeader>
    </Card>
  );
}

function WorkCard({ href, label, value, tone }: { href: string; label: string; value: number; tone?: "warning" | "critical" }) {
  return (
    <Link href={href} className="rounded-3xl border border-border bg-card p-5 shadow-card hover:border-foreground/30">
      <p className={tone === "critical" ? "text-stat font-semibold tabular text-critical" : tone === "warning" ? "text-stat font-semibold tabular text-warning" : "text-stat font-semibold tabular"}>{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </Link>
  );
}
