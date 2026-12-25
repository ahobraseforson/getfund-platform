"use client";

import { useActionState, useState } from "react";
import { Flag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
// Type-only import: no server code reaches the browser.
import type { ReportState } from "@/features/opportunities";

/** "Report wrong info": opens a short form in place. */
export function ReportForm({ opportunityId, action }: { opportunityId: string; action: (prev: ReportState, fd: FormData) => Promise<ReportState> }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, {});

  if (state.ok) {
    return <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success" role="status">Thanks. Our team will check this against the official page.</p>;
  }
  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Flag data-icon="inline-start" aria-hidden /> Report wrong info
      </Button>
    );
  }
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="opportunity_id" value={opportunityId} />
      {/* Honeypot for bots; hidden from people and screen readers. */}
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label htmlFor="report-message" className="text-sm font-medium">What&apos;s wrong or out of date?</label>
      <textarea
        id="report-message" name="message" required minLength={5} maxLength={2000} rows={3}
        placeholder="e.g. The deadline moved to 30 April. Source: the funder's page."
        className="w-full rounded-2xl border border-input bg-card px-4 py-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      />
      {state.error && <p className="text-sm text-critical" role="alert">{state.error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>{pending && <Loader2 className="animate-spin" aria-hidden />}Send report</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
