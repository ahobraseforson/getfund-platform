import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { AiStatusNote } from "@/components/admin/ai-status-note";
import { getAiStatus, listCandidates, listSources, readPageWithAi } from "@/features/data-ops";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "AI inbox" };

export default function CandidatesPage({ searchParams }: PageProps<"/admin/candidates">) {
  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Admin · Data</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">AI inbox</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Paste a funder&apos;s page and the AI fills in a draft with the exact words it used. Nothing here is public:
          you check it, then create a draft listing and confirm the six checks as usual.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<"/admin/candidates">, "searchParams">) {
  await requireStaff("/admin/candidates");
  const sp = await searchParams;
  const view = sp.view === "done" ? "done" : "new";
  const [status, candidates, sources] = await Promise.all([getAiStatus(), listCandidates(view), listSources()]);
  const disabled = Boolean(status.blockedReason);

  return (
    <div className="space-y-8">
      <ActionForm action={readPageWithAi} className="space-y-4 rounded-3xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 text-h3 font-semibold"><Sparkles className="size-5" aria-hidden /> Read a page with AI</h2>
        <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
          <div className="space-y-2">
            <label htmlFor="c-url" className="text-sm font-medium">Link to the opportunity page</label>
            <Input id="c-url" name="url" type="url" required placeholder="https://" className="h-10 rounded-xl" disabled={disabled} />
          </div>
          <div className="space-y-2">
            <label htmlFor="c-source" className="text-sm font-medium">From source (optional)</label>
            <select id="c-source" name="source_id" defaultValue="" disabled={disabled} className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm">
              <option value="">None</option>
              {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <AiStatusNote status={status} />
        <p className="text-xs text-muted-foreground">
          We only read public pages, respect robots.txt and never log in. Reading takes up to a minute.
        </p>
        <SubmitButton disabled={disabled}>Read page</SubmitButton>
      </ActionForm>

      <div className="flex gap-2" role="tablist" aria-label="Show">
        {(["new", "done"] as const).map((v) => (
          <Link key={v} href={v === "new" ? "/admin/candidates" : "/admin/candidates?view=done"} role="tab" aria-selected={view === v}
            className={cn("rounded-full px-4 py-1.5 text-sm", view === v ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            {v === "new" ? "To review" : "Reviewed"}
          </Link>
        ))}
      </div>

      {candidates.length === 0 ? (
        <p className="text-sm text-muted-foreground">{view === "new" ? "Nothing to review." : "Nothing reviewed yet."}</p>
      ) : (
        <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
          {candidates.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/candidates/${c.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-muted/50">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {c.title || c.page_title || "Untitled page"}
                    {c.status !== "new" && <Badge variant={c.status === "promoted" ? "success" : "neutral"}>{c.status}</Badge>}
                    {c.possibly_expired && <Badge variant="warning">Possibly expired</Badge>}
                    {c.missing_fields.length > 0 && <Badge variant="neutral">{c.missing_fields.length} missing</Badge>}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{c.discovered_url}</p>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
