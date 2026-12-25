import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CheckCircle2, CircleDashed, ExternalLink, Pencil, RotateCcw, TriangleAlert } from "lucide-react";
import { ConstraintKind } from "@tvn/shared";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ExpirationPill, VerificationPill } from "@/components/brand/status-pill";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import {
  CHECKS, addRequirement, checkState, describeCheck, getOpportunityForStaff, removeRequirement, setListingState,
  unverifyCheck, verifyCheck, type OpportunityDetail,
} from "@/features/data-ops";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Verify opportunity" };

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" }).format(new Date(iso));

export default function OpportunityPage({ params, searchParams }: PageProps<"/admin/opportunities/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full rounded-3xl" />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Detail({ params, searchParams }: Pick<PageProps<"/admin/opportunities/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  await requireStaff(`/admin/opportunities/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getOpportunityForStaff(id);
  if (!data) notFound();
  const { opportunity: o, requirements, verifications, changes, reports, names } = data;

  const recorded = verifications.map((v) => v.check_kind);
  const byCheck = Object.fromEntries(verifications.map((v) => [v.check_kind, v]));
  const live = o.visibility === "public" && o.publish_ready && !o.archived_at;
  const blocked = o.visibility === "public" && !o.publish_ready && !o.archived_at;
  const subject = { ...o, requirementCount: requirements.length };
  const openReports = reports.filter((r) => r.status === "open");

  return (
    <div className="space-y-8">
      {(sp.created || sp.saved) && (
        <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success" role="status">
          {sp.created ? "Draft created. Now confirm each check against the official page." : "Changes saved."}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href="/admin/opportunities" className="text-sm underline underline-offset-4">← Opportunities</Link>
          <Eyebrow className="mt-4">{o.type.replace(/_/g, " ")} · {o.organizations?.name ?? "No funder set"}</Eyebrow>
          <h1 className="mt-3 text-h2 font-semibold">{o.title}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <VerificationPill status={o.verification_status} verifiedAt={o.last_verified_at ? new Date(o.last_verified_at) : null} />
            <ExpirationPill status={o.expiration_status} />
            {o.archived_at ? <Badge variant="neutral">Archived</Badge> : live ? <Badge variant="success">Live</Badge> : blocked ? <Badge variant="critical">Blocked</Badge> : <Badge variant="neutral">Draft</Badge>}
            {o.flags.map((f) => <Badge key={f} variant="warning">{f.replace(/_/g, " ")}</Badge>)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {o.official_url && (
            <a href={o.official_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              Official page <ExternalLink data-icon="inline-end" aria-hidden />
            </a>
          )}
          <Link href={`/admin/opportunities/${o.id}/edit`} className={buttonVariants({ variant: "outline" })}>
            <Pencil data-icon="inline-start" aria-hidden /> Edit details
          </Link>
        </div>
      </div>

      <PublishPanel o={o} live={live} blocked={blocked} />

      {openReports.length > 0 && (
        <section className="rounded-3xl border border-warning/40 bg-warning-soft p-5 text-warning">
          <h2 className="font-semibold">{openReports.length} open report{openReports.length > 1 ? "s" : ""} from users</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {openReports.map((r) => <li key={r.id}>{r.message}</li>)}
          </ul>
          <Link href="/admin/reports" className="mt-2 inline-block text-sm underline underline-offset-4">Go to reports</Link>
        </section>
      )}

      <section aria-labelledby="checks-h" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="checks-h" className="text-h3 font-semibold">The six checks</h2>
          <p className="text-sm text-muted-foreground tabular">{o.verified_checks.length} of 6 confirmed</p>
        </div>
        <p className="text-sm text-muted-foreground">
          Open the official page, compare each item, and confirm only what the page actually says. The first three are needed to publish.
        </p>
        <ol className="space-y-3">
          {CHECKS.map((c) => {
            const state = checkState(c.key, o.verified_checks, recorded);
            const rec = byCheck[c.key];
            const lines = describeCheck(c.key, subject);
            const missing = lines.some((l) => l.value === null);
            return (
              <li key={c.key} className={cn("rounded-3xl border bg-card p-5", state === "confirmed" ? "border-success/40" : state === "changed" ? "border-warning/50" : "border-border")}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 basis-80">
                    <div className="flex flex-wrap items-center gap-2">
                      {state === "confirmed" ? <CheckCircle2 className="size-5 text-success" aria-hidden />
                        : state === "changed" ? <TriangleAlert className="size-5 text-warning" aria-hidden />
                        : <CircleDashed className="size-5 text-muted-foreground" aria-hidden />}
                      <h3 className="font-semibold">{c.label}</h3>
                      {c.publishRequired && <Badge variant="info">Needed to publish</Badge>}
                      <span className="sr-only">
                        {state === "confirmed" ? "Confirmed" : state === "changed" ? "Changed since it was confirmed" : "Not checked"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{c.question}</p>
                    <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
                      {lines.map((l) => (
                        <div key={l.label} className="contents">
                          <dt className="text-muted-foreground">{l.label}</dt>
                          <dd className={cn("break-words", l.value === null && "text-warning")}>{l.value ?? "Missing"}</dd>
                        </div>
                      ))}
                    </dl>
                    {state !== "unchecked" && rec && (
                      <p className={cn("mt-3 text-xs", state === "changed" ? "text-warning" : "text-muted-foreground")}>
                        {state === "changed" ? "Was confirmed" : "Confirmed"} {fmt(rec.verified_at)} by {rec.verified_by ? names[rec.verified_by] ?? "a team member" : "a former team member"}
                        {state === "changed" && ". A value has changed since, so it needs confirming again"}
                        {rec.note ? `. Note: ${rec.note}` : ""}
                      </p>
                    )}
                  </div>
                  <div className="w-full sm:w-72">
                    {state === "confirmed" ? (
                      <ActionForm action={unverifyCheck} successMessage={`${c.label} un-confirmed`} className="flex flex-col gap-2">
                        <input type="hidden" name="opportunity_id" value={o.id} />
                        <input type="hidden" name="check" value={c.key} />
                        <SubmitButton variant="ghost" size="sm"><RotateCcw data-icon="inline-start" aria-hidden /> Withdraw</SubmitButton>
                      </ActionForm>
                    ) : (
                      <ActionForm action={verifyCheck} successMessage={`${c.label} confirmed`} className="flex flex-col gap-2">
                        <input type="hidden" name="opportunity_id" value={o.id} />
                        <input type="hidden" name="check" value={c.key} />
                        <label htmlFor={`note-${c.key}`} className="sr-only">Note for {c.label}</label>
                        <Input id={`note-${c.key}`} name="note" placeholder="Note (optional), e.g. section heading" maxLength={1000} className="h-9 rounded-xl" />
                        <SubmitButton size="sm" disabled={missing && c.key !== "funding_amount" && c.key !== "application_deadline"}>
                          <CheckCircle2 data-icon="inline-start" aria-hidden /> Confirm {c.label.toLowerCase()}
                        </SubmitButton>
                        {missing && <p className="text-xs text-warning">Some values are missing. Fill them in with Edit details, or confirm only if the page truly doesn&apos;t say.</p>}
                      </ActionForm>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="req-h" className="space-y-3">
        <h2 id="req-h" className="text-h3 font-semibold">Other eligibility requirements</h2>
        <p className="text-sm text-muted-foreground">Rules beyond stage, sector and location, quoted word-for-word from the official page. Covered by the Eligibility check.</p>
        {requirements.length > 0 && (
          <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
            {requirements.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><Badge variant="neutral">{r.kind.replace(/_/g, " ")}</Badge> {String(r.value)} {!r.is_hard && <span className="text-muted-foreground">(preferred, not required)</span>}</p>
                  {r.quote && <blockquote className="mt-2 border-l-2 border-border pl-3 text-sm text-muted-foreground">“{r.quote}”</blockquote>}
                </div>
                <ActionForm action={removeRequirement} successMessage="Requirement removed">
                  <input type="hidden" name="requirement_id" value={r.id} />
                  <SubmitButton variant="ghost" size="sm">Remove</SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addRequirement} successMessage="Requirement added" className="grid gap-3 rounded-3xl border border-dashed border-border p-5 md:grid-cols-[12rem_1fr]">
          <input type="hidden" name="opportunity_id" value={o.id} />
          <label className="text-sm font-medium" htmlFor="req-kind">Kind</label>
          <select id="req-kind" name="kind" className="h-10 rounded-xl border border-input bg-card px-3 text-sm">
            {ConstraintKind.values.map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}
          </select>
          <label className="text-sm font-medium" htmlFor="req-value">Requirement</label>
          <Input id="req-value" name="value" placeholder="e.g. Registered company in Ghana" maxLength={500} required className="h-10 rounded-xl" />
          <label className="text-sm font-medium" htmlFor="req-quote">Quote from the page</label>
          <textarea id="req-quote" name="quote" rows={2} maxLength={2000} className="rounded-xl border border-input bg-card px-3 py-2 text-sm" />
          <span />
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_hard" defaultChecked className="size-4 accent-green-ink" /> Strict requirement</label>
            <SubmitButton size="sm" variant="outline">Add requirement</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <section aria-labelledby="hist-h" className="space-y-3">
        <h2 id="hist-h" className="text-h3 font-semibold">History</h2>
        {changes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-3xl border border-border bg-card text-sm">
            {changes.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 px-5 py-3">
                <span className="min-w-0">
                  <span className="font-mono text-xs">{c.field}</span>{" "}
                  {c.field.startsWith("check:")
                    ? ((c.new_value as { verified?: boolean } | null)?.verified ? "confirmed" : "withdrawn")
                    : <span className="text-muted-foreground">{short(c.old_value)} → {short(c.new_value)}</span>}
                  {c.reason && <span className="text-muted-foreground"> · {c.reason}</span>}
                </span>
                <span className="text-muted-foreground tabular">{c.changed_by ? names[c.changed_by] ?? "Team member" : "System"} · {fmt(c.changed_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function short(v: unknown): string {
  if (v === null || v === undefined) return "empty";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}

function PublishPanel({ o, live, blocked }: { o: OpportunityDetail; live: boolean; blocked: boolean }) {
  const needed = CHECKS.filter((c) => c.publishRequired && !o.verified_checks.includes(c.key)).map((c) => c.label.toLowerCase());
  const op = (name: string, label: string, variant: "default" | "outline" | "ghost" | "destructive" = "outline", message = "Updated") => (
    <ActionForm action={setListingState} successMessage={message}>
      <input type="hidden" name="opportunity_id" value={o.id} />
      <input type="hidden" name="op" value={name} />
      <SubmitButton variant={variant} size="sm">{label}</SubmitButton>
    </ActionForm>
  );

  return (
    <section aria-label="Publishing" className={cn("flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5", blocked ? "border-critical/40 bg-critical-soft" : "border-border bg-card")}>
      <div className="text-sm">
        {o.archived_at ? <p><strong>Archived.</strong> Hidden from everyone. Restore it to edit and publish again.</p>
          : live ? <p><strong>Live.</strong> Visitors can see this listing{o.published_at ? ` (published ${fmt(o.published_at)})` : ""}.</p>
          : blocked ? <p className="text-critical"><strong>Blocked.</strong> Set to public, but {needed.join(", ")} must be re-confirmed before visitors can see it.</p>
          : needed.length ? <p><strong>Draft.</strong> To publish, confirm: {needed.join(", ")}.</p>
          : <p><strong>Ready to publish.</strong> The required checks are confirmed{o.verified_checks.length < 6 ? "; unconfirmed details will be labelled for founders" : ""}.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {o.archived_at ? op("restore", "Restore", "outline", "Restored")
          : <>
              {o.visibility === "hidden" && op("publish", "Publish", "default", "Published")}
              {o.visibility === "public" && op("unpublish", "Unpublish", "outline", "Unpublished")}
              {o.flags.length > 0 && op("clear_flags", "Clear flags", "ghost", "Flags cleared")}
              {op("archive", "Archive", "ghost", "Archived")}
            </>}
      </div>
    </section>
  );
}
