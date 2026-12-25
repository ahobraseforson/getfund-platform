import type { Metadata } from "next";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { SourceKind } from "@tvn/shared";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { AiStatusNote } from "@/components/admin/ai-status-note";
import {
  checkSourceForChanges, getAiStatus, getReferenceData, listSources, readPageWithAi, saveSource, toggleSource,
} from "@/features/data-ops";

export const metadata: Metadata = { title: "Sources" };

export default function SourcesPage() {
  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Admin · Data</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Sources</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Official places we collect opportunities from: funder sites, government portals, accelerators.
          &ldquo;Check for changes&rdquo; re-reads a page for free and flags listings that rely on it if the text changed.
          &ldquo;Read with AI&rdquo; drafts an opportunity from it for you to review.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
        <Sources />
      </Suspense>
    </div>
  );
}

async function Sources() {
  await requireStaff("/admin/sources");
  const [sources, reference, ai] = await Promise.all([listSources(), getReferenceData(), getAiStatus()]);

  return (
    <div className="space-y-8">
      <ActionForm action={saveSource} successMessage="Source added" className="grid gap-4 rounded-3xl border border-border bg-card p-5 md:grid-cols-2">
        <h2 className="text-h3 font-semibold md:col-span-2">Add a source</h2>
        <div className="space-y-2">
          <label htmlFor="s-name" className="text-sm font-medium">Name</label>
          <Input id="s-name" name="name" required maxLength={200} placeholder="e.g. Ghana Enterprises Agency" className="h-10 rounded-xl" />
        </div>
        <div className="space-y-2">
          <label htmlFor="s-url" className="text-sm font-medium">Page link</label>
          <Input id="s-url" name="url" type="url" required placeholder="https://" className="h-10 rounded-xl" />
        </div>
        <div className="space-y-2">
          <label htmlFor="s-kind" className="text-sm font-medium">Kind</label>
          <select id="s-kind" name="kind" defaultValue="org_site" className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm">
            {SourceKind.values.map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label htmlFor="s-country" className="text-sm font-medium">Country</label>
            <select id="s-country" name="country_iso2" defaultValue="GH" className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm">
              <option value="">Not specific</option>
              {reference.countries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="s-every" className="text-sm font-medium">Check every (days)</label>
            <Input id="s-every" name="crawl_every_days" type="number" min={1} max={365} defaultValue={7} className="h-10 rounded-xl tabular" />
          </div>
        </div>
        <div className="space-y-2 md:col-span-2">
          <label htmlFor="s-notes" className="text-sm font-medium">Notes</label>
          <Input id="s-notes" name="notes" maxLength={1000} placeholder="e.g. Calls usually open in March" className="h-10 rounded-xl" />
        </div>
        <div className="md:col-span-2"><SubmitButton>Add source</SubmitButton></div>
      </ActionForm>

      <AiStatusNote status={ai} />

      {sources.length === 0 ? (
        <p className="text-sm text-muted-foreground">No sources yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
          {sources.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0 flex-1 basis-72">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {s.name}
                  <Badge variant="neutral">{s.kind.replace(/_/g, " ")}</Badge>
                  {s.country_iso2 && <Badge variant="neutral">{s.country_iso2}</Badge>}
                  {!s.active && <Badge variant="warning">Paused</Badge>}
                </p>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 truncate text-sm text-muted-foreground underline underline-offset-4">
                  <span className="truncate">{s.url}</span> <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                </a>
                <p className="text-xs text-muted-foreground">
                  Every {s.crawl_every_days} days · {s.last_crawled_at ? `last checked ${new Date(s.last_crawled_at).toLocaleDateString("en-GB")}` : "not checked yet"}
                  {s.notes ? ` · ${s.notes}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <ActionForm action={checkSourceForChanges} successMessage="Checked">
                  <input type="hidden" name="source_id" value={s.id} />
                  <SubmitButton variant="outline" size="sm">Check for changes</SubmitButton>
                </ActionForm>
                <ActionForm action={readPageWithAi}>
                  <input type="hidden" name="source_id" value={s.id} />
                  <input type="hidden" name="url" value={s.url} />
                  <SubmitButton variant="outline" size="sm" disabled={Boolean(ai.blockedReason)}>Read with AI</SubmitButton>
                </ActionForm>
                <ActionForm action={toggleSource} successMessage={s.active ? "Source paused" : "Source resumed"}>
                  <input type="hidden" name="source_id" value={s.id} />
                  <input type="hidden" name="active" value={String(!s.active)} />
                  <SubmitButton variant="ghost" size="sm">{s.active ? "Pause" : "Resume"}</SubmitButton>
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
