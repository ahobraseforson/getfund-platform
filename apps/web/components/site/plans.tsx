import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FREE = [
  "Browse and search every verified listing",
  "5 AI funding matches a month",
  "Eligibility check on country, region and stage",
  "Save up to 10 opportunities",
  "Simple list to track your applications",
];

const PRO = [
  "Unlimited AI matches (fair use)",
  "Every requirement checked, with the funder's own words",
  "All filters: amount, deadline, sector, equity-free and more",
  "Save up to 200 opportunities",
  "Board, calendar, notes and a calendar feed",
  "Email reminders before deadlines",
  "100 AI application drafts a month",
];

/**
 * Free and Pro cards. While billing is switched off (Paystack not approved yet),
 * Pro shows "Coming soon" and nobody can be charged.
 */
export function PlanCards({ billingEnabled, yearly = false }: { billingEnabled: boolean; yearly?: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col rounded-3xl border border-border bg-card p-6 sm:p-8">
        <h3 className="text-h3 font-semibold">Free</h3>
        <p className="mt-1 text-sm text-muted-foreground">Find what fits and start applying.</p>
        <p className="mt-6 flex items-baseline gap-2"><span className="text-stat font-semibold">GHS 0</span><span className="text-muted-foreground">forever</span></p>
        <Link href="/start" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-6 w-full")}>Start free</Link>
        <ul className="mt-8 space-y-3 text-sm">
          {FREE.map((f) => <li key={f} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{f}</li>)}
        </ul>
      </div>

      <div className="dark relative flex flex-col overflow-hidden rounded-3xl border border-primary/40 bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklch,var(--brand-green),transparent_72%),transparent_60%),linear-gradient(160deg,var(--brand-navy),var(--brand-navy-deep))] p-6 text-foreground shadow-glow sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-h3 font-semibold">Pro</h3>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            <Sparkles className="size-3.5" aria-hidden /> Recommended
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Everything to apply well, and on time.</p>
        <p className="mt-6 flex items-baseline gap-2">
          <span className="text-stat font-semibold">GHS {yearly ? "990" : "99"}</span>
          <span className="text-muted-foreground">{yearly ? "/ year (2 months free)" : "/ month"}</span>
        </p>
        {!yearly && <p className="mt-1 text-xs text-muted-foreground">or GHS 990 a year, about 2 months free</p>}
        {billingEnabled ? (
          <Link href="/signin?next=%2Fapp%2Fbilling" className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}>Get Pro</Link>
        ) : (
          <span className={cn(buttonVariants({ size: "lg", variant: "outline" }), "pointer-events-none mt-6 w-full opacity-80")} aria-disabled="true">
            Coming soon
          </span>
        )}
        {!billingEnabled && <p className="mt-2 text-xs text-muted-foreground">Payments open soon through Paystack. Start free today; there is nothing to cancel.</p>}
        <ul className="mt-8 space-y-3 text-sm">
          {PRO.map((f) => <li key={f} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />{f}</li>)}
        </ul>
      </div>
    </div>
  );
}
