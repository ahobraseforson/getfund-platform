import type { ExpirationStatus, VerificationStatus } from "@tvn/shared";

export type StatusTone = "success" | "warning" | "info" | "critical" | "neutral";

/** Display rules for verification status (product-requirements.md §6.4).
 *  `unverified` exists for completeness; founders never see such listings. */
export const verificationDisplay: Record<VerificationStatus, { label: string; tone: StatusTone; hint: string }> = {
  verified: {
    label: "Verified",
    tone: "success",
    hint: "Checked by our team against the official source.",
  },
  partially_verified: {
    label: "Unverified details",
    tone: "warning",
    hint: "Some details are not confirmed yet. Check the official source before you apply.",
  },
  needs_reverification: {
    label: "Re-check pending",
    tone: "warning",
    hint: "This was verified before, but it is due for another check. Confirm on the official source.",
  },
  unverified: {
    label: "Unverified",
    tone: "neutral",
    hint: "Not checked by our team.",
  },
};

export const expirationDisplay: Record<ExpirationStatus, { label: string; tone: StatusTone }> = {
  open: { label: "Open", tone: "success" },
  closing_soon: { label: "Closing soon", tone: "warning" },
  expired: { label: "Closed", tone: "critical" },
  unknown: { label: "Status unknown", tone: "neutral" },
};

/** "Verified 12 Dec 2026" style label, in the user's locale and time zone. */
export function formatVerifiedOn(date: Date, locale = "en-GB", timeZone = "Africa/Accra"): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone }).format(date);
}
