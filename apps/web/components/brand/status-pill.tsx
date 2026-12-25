import { BadgeCheck, Bot, CircleAlert, CircleDot, Clock, CircleX, CircleHelp } from "lucide-react";
import type { ExpirationStatus, VerificationStatus } from "@tvn/shared";
import { Badge } from "@/components/ui/badge";
import { expirationDisplay, formatVerifiedOn, verificationDisplay } from "./status";

const verificationIcon = {
  verified: BadgeCheck,
  partially_verified: CircleAlert,
  needs_reverification: CircleAlert,
  unverified: CircleHelp,
} as const;

const expirationIcon = {
  open: CircleDot,
  closing_soon: Clock,
  expired: CircleX,
  unknown: CircleHelp,
} as const;

const AI_HINT = "Our AI research compared this listing with the official page. A person has not reviewed it yet, so confirm details on the official page.";

/**
 * Verification badge. Shows the date for verified listings; the hint is exposed as a title and to screen readers.
 * `reviewedByPerson={false}` marks listings whose checks were done by AI research only.
 */
export function VerificationPill({ status, verifiedAt, reviewedByPerson = true }: { status: VerificationStatus; verifiedAt?: Date | null; reviewedByPerson?: boolean }) {
  if (!reviewedByPerson && status !== "unverified") {
    return (
      <Badge variant="info" title={AI_HINT}>
        <Bot data-icon="inline-start" aria-hidden="true" />
        AI-checked · not yet reviewed
        <span className="sr-only">. {AI_HINT}</span>
      </Badge>
    );
  }
  const d = verificationDisplay[status];
  const Icon = verificationIcon[status];
  const label = status === "verified" && verifiedAt ? `Verified ${formatVerifiedOn(verifiedAt)}` : d.label;
  return (
    <Badge variant={d.tone} title={d.hint}>
      <Icon data-icon="inline-start" aria-hidden="true" />
      {label}
      <span className="sr-only">. {d.hint}</span>
    </Badge>
  );
}

export function ExpirationPill({ status, deadlineLabel }: { status: ExpirationStatus; deadlineLabel?: string }) {
  const d = expirationDisplay[status];
  const Icon = expirationIcon[status];
  return (
    <Badge variant={d.tone}>
      <Icon data-icon="inline-start" aria-hidden="true" />
      {d.label}
      {deadlineLabel ? <span className="font-normal opacity-80">· {deadlineLabel}</span> : null}
    </Badge>
  );
}

/** Inline marker for a single field that a human has not confirmed. */
export function NotConfirmed() {
  return (
    <span className="inline-flex items-center gap-1 text-warning" title="Not confirmed by our team yet. Check the official source.">
      <CircleAlert className="size-3.5" aria-hidden="true" />
      Not confirmed
    </span>
  );
}
