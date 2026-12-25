import Link from "next/link";
import { CalendarClock, Coins } from "lucide-react";
import type { ExpirationStatus, VerificationStatus } from "@tvn/shared";
import { ExpirationPill, VerificationPill } from "@/components/brand/status-pill";
import { TYPE_LABELS, formatAmount, windowLabel, type OpportunityCard as Card } from "@/features/opportunities";
import { cn } from "@/lib/utils";

/** White listing card used on the home page and in the directory. */
export function OpportunityCard({ o, className }: { o: Card; className?: string }) {
  const amount = formatAmount(o.amount_min, o.amount_max, o.currency);
  return (
    <article className={cn("light group relative flex flex-col rounded-3xl border border-border bg-card p-5 text-foreground shadow-card transition-shadow hover:shadow-float", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow !text-[0.6875rem]">{TYPE_LABELS[o.type as keyof typeof TYPE_LABELS] ?? "Opportunity"}</span>
        <span className="ml-auto"><ExpirationPill status={o.expiration_status as ExpirationStatus} /></span>
      </div>
      <h3 className="mt-3 text-h3 font-semibold">
        <Link href={`/opportunities/${o.slug}`} className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none">
          {o.title}
        </Link>
      </h3>
      {o.organizations?.name && <p className="mt-1 text-sm text-muted-foreground">{o.organizations.name}</p>}
      {o.summary && <p className="mt-3 line-clamp-2 text-sm text-foreground/80">{o.summary}</p>}
      <div className="mt-auto space-y-1.5 pt-4 text-sm">
        <p className="flex items-center gap-2"><CalendarClock className="size-4 text-muted-foreground" aria-hidden /> {windowLabel(o)}</p>
        {amount && <p className="flex items-center gap-2"><Coins className="size-4 text-muted-foreground" aria-hidden /> {amount}</p>}
      </div>
      <div className="relative z-10 mt-4 border-t border-border pt-3">
        <VerificationPill status={o.verification_status as VerificationStatus} verifiedAt={o.last_verified_at ? new Date(o.last_verified_at) : null} reviewedByPerson={o.reviewed_by_person} />
      </div>
    </article>
  );
}
