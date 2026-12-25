import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { FIELD_KEYS, FIELD_LABELS, getCandidate, setCandidateStatus, type Confidence } from "@/features/data-ops";

export const metadata: Metadata = { title: "Review AI draft" };

export default function CandidatePage({ params, searchParams }: PageProps<"/admin/candidates/[id]">) {
  return (
    <div className="max-w-5xl space-y-8">
      <Link href="/admin/candidates" className="text-sm underline underline-offset-4">← AI inbox</Link>
      <Suspense fallback={<Skeleton className="h-[40rem] w-full rounded-3xl" />}>
        <Candidate params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const CONFIDENCE: Record<Confidence, { label: string; variant: "success" | "warning" | "critical" }> = {
  high: { label: "Sure", variant: "success" },
  medium: { label: "Check", variant: "warning" },
  low: { label: "Unsure", variant: "critical" },
};

const human = (s: string) => s.replace(/_/g, " ");

function show(value: unknown): string {
  if (Array.isArray(value)) return value.length ? value.map(String).map(human).join(", ") : "";
  if (typeof value === "string") return value === "unknown" ? "" : value;
  return String(value ?? "");
}

async function Candidate({ params, searchParams }: Pick<PageProps<"/admin/candidates/[id]">, "params" | "searchParams">) {
  await requireStaff("/admin/candidates");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCandidate(id);
  if (!c) notFound();
  const e = c.extraction;
  const flagged = Number(sp.flagged ?? 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Eyebrow>AI draft · {c.status === "new" ? "to review" : c.status}</Eyebrow>
          <h1 className="mt-3 text-h2 font-semibold">{e?.title.value || c.page_title || "Untitled page"}</h1>
          {c.discovered_url && (
            <a href={c.discovered_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex max-w-full items-center gap-1 text-sm text-muted-foreground underline underline-offset-4">
              <span className="truncate">{c.discovered_url}</span> <ExternalLink className="size-3.5 shrink-0" aria-hidden />
            </a>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Read {new Date(c.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
            {c.source ? ` · source: ${c.source.name}` : ""}{c.model ? ` · ${c.model}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {c.status === "new" && e && (
            <Link href={`/admin/opportunities/new?candidate=${c.id}`} className={buttonVariants()}>Create draft from this</Link>
          )}
          {c.status === "new" ? (
            <ActionForm action={setCandidateStatus} successMessage="Rejected">
              <input type="hidden" name="candidate_id" value={c.id} />
              <input type="hidden" name="op" value="reject" />
              <SubmitButton variant="outline">Reject</SubmitButton>
            </ActionForm>
          ) : (
            <ActionForm action={setCandidateStatus} successMessage="Back in the inbox">
              <input type="hidden" name="candidate_id" value={c.id} />
              <input type="hidden" name="op" value="reopen" />
              <SubmitButton variant="outline">Move back to inbox</SubmitButton>
            </ActionForm>
          )}
          {c.opportunity_id && (
            <Link href={`/admin/opportunities/${c.opportunity_id}`} className={buttonVariants({ variant: "outline" })}>Open listing</Link>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {flagged > 0 && (
          <Notice tone="info">This page changed since we last read it. {flagged} listing(s) that use it were flagged for re-checking.</Notice>
        )}
        {!e && <Notice tone="critical">This AI result can&apos;t be shown (its format is out of date). Reject it and read the page again.</Notice>}
        {e && !e.is_funding_opportunity && (
          <Notice tone="warning">The AI thinks this page is not one specific funding opportunity (it may be a list, news or a home page).</Notice>
        )}
        {c.possibly_expired && <Notice tone="warning">This round may be over. Check the dates on the page.</Notice>}
        {c.input_truncated && <Notice tone="warning">The page was very long, so the AI only read the first part. Check the rest by hand.</Notice>}
        {e?.notes_for_editor && <Notice tone="info">AI note: {e.notes_for_editor}</Notice>}
      </div>

      {c.duplicates.length > 0 && c.status === "new" && (
        <section className="space-y-3 rounded-3xl border border-warning/40 bg-warning-soft/40 p-5">
          <h2 className="font-semibold">We may already have this</h2>
          <ul className="space-y-2">
            {c.duplicates.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3">
                <span className="min-w-0">
                  <Link href={`/admin/opportunities/${d.id}`} className="font-medium underline underline-offset-4">{d.title}</Link>
                  <span className="ml-2 text-xs text-muted-foreground">{d.reason}</span>
                </span>
                <ActionForm action={setCandidateStatus} successMessage="Marked as duplicate">
                  <input type="hidden" name="candidate_id" value={c.id} />
                  <input type="hidden" name="op" value="duplicate" />
                  <input type="hidden" name="opportunity_id" value={d.id} />
                  <SubmitButton variant="outline" size="sm">It&apos;s the same one</SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
        </section>
      )}

      {e && (
        <section className="space-y-3">
          <h2 className="text-h3 font-semibold">What the AI found</h2>
          <p className="text-sm text-muted-foreground">
            <CheckCircle2 className="inline size-4 text-success" aria-hidden /> means the quote was found word for word on the page.{" "}
            <AlertTriangle className="inline size-4 text-warning" aria-hidden /> means it wasn&apos;t: treat that value as unconfirmed.
          </p>
          <div className="overflow-x-auto rounded-3xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="px-4 py-3 font-medium">Field</th><th className="px-4 py-3 font-medium">Value</th><th className="px-4 py-3 font-medium">From the page</th><th className="px-4 py-3 font-medium">AI</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {FIELD_KEYS.map((k) => {
                  const f = e[k];
                  const value = show(f.value);
                  const checked = c.quotesChecked[k];
                  return (
                    <tr key={k} className="align-top">
                      <th scope="row" className="whitespace-nowrap px-4 py-3 text-left font-medium">{FIELD_LABELS[k]}</th>
                      <td className="px-4 py-3">{value || <span className="text-muted-foreground">Not stated</span>}</td>
                      <td className="max-w-md px-4 py-3 text-muted-foreground">
                        {f.quote ? (
                          <span className="flex gap-2">
                            {checked
                              ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Found on the page" />
                              : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-label="Not found on the page" />}
                            <q>{f.quote}</q>
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3">{value && <Badge variant={CONFIDENCE[f.confidence].variant}>{CONFIDENCE[f.confidence].label}</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {e && (
        <section className="space-y-3">
          <h2 className="text-h3 font-semibold">Eligibility requirements</h2>
          {e.requirements.length === 0 ? (
            <p className="text-sm text-muted-foreground">None found on the page.</p>
          ) : (
            <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
              {e.requirements.map((r, i) => (
                <li key={i} className="space-y-1 px-5 py-3 text-sm">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {r.text} <Badge variant="neutral">{human(r.kind)}</Badge>{!r.is_hard && <Badge variant="info">preference</Badge>}
                  </p>
                  {r.quote && (
                    <p className="flex gap-2 text-muted-foreground">
                      {c.quotesChecked[`requirements.${i}`]
                        ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Found on the page" />
                        : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-label="Not found on the page" />}
                      <q>{r.quote}</q>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">These are copied to the draft. You still confirm them in the eligibility check.</p>
        </section>
      )}

      {c.missing_fields.length > 0 && (
        <p className="text-sm text-muted-foreground">Not stated on the page: {c.missing_fields.map(human).join(", ")}.</p>
      )}
    </div>
  );
}

function Notice({ tone, children }: { tone: "info" | "warning" | "critical"; children: React.ReactNode }) {
  const cls = { info: "bg-info-soft text-info", warning: "bg-warning-soft text-warning", critical: "bg-critical-soft text-critical" }[tone];
  return <p className={`rounded-2xl px-4 py-3 text-sm ${cls}`} role="status">{children}</p>;
}
