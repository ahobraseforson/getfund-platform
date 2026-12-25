/**
 * Domain enums shared by the app and validated at boundaries.
 * They mirror the Postgres enums in supabase/migrations (see docs/database-schema.md §1).
 * Keep both in sync: packages/db/src/enums.test.ts fails if they differ.
 */
import { z } from "zod";

const e = <T extends readonly [string, ...string[]]>(values: T) => ({
  values,
  schema: z.enum(values),
});

export const OpportunityType = e([
  "grant", "accelerator", "incubator", "competition", "fellowship",
  "investor", "loan", "prize", "program", "other",
] as const);

export const VerificationStatus = e([
  "unverified", "partially_verified", "verified", "needs_reverification",
] as const);

export const ExpirationStatus = e(["open", "closing_soon", "expired", "unknown"] as const);

export const VisibilityStatus = e(["hidden", "public"] as const);

/** The six checks a human must confirm (owner decision D-08). */
export const VerificationCheck = e([
  "official_source", "funding_amount", "application_deadline",
  "eligibility_requirements", "geographic_restrictions", "application_url",
] as const);

export const StartupStage = e(["idea", "pre_seed", "seed", "series_a", "series_b_plus"] as const);

export const RevenueBand = e(["none", "under_10k", "10k_100k", "100k_1m", "over_1m"] as const);

export const FactStatus = e(["suggested", "confirmed", "rejected"] as const);

export const WindowStatus = e(["open", "rolling", "upcoming", "closed", "unknown"] as const);

export const FeeStatus = e(["yes", "no", "unknown"] as const);

export const DeliveryFormat = e(["remote", "in_person", "hybrid", "unknown"] as const);

export const ApplyPathKind = e(["form", "account", "email", "offline", "outreach", "closed", "unknown"] as const);

export const AmountKind = e([
  "grant", "equity_investment", "loan", "prize", "in_kind", "credits", "mixed", "unknown",
] as const);

export const ConstraintKind = e([
  "country", "region", "stage", "sector", "entity_required", "revenue_cap", "company_age",
  "founder_identity", "individual_only", "team_size", "prerequisite", "other",
] as const);

export const OpportunityFlag = e([
  "stale", "source_changed", "reported", "broken_link", "missing_amount", "missing_deadline",
  "missing_eligibility", "missing_apply_url", "possibly_expired", "duplicate_suspect",
] as const);

export const SourceKind = e(["org_site", "gov_portal", "accelerator", "foundation", "investor", "dfi", "other"] as const);

export const CandidateStatus = e(["new", "promoted", "duplicate", "rejected"] as const);

export const CandidateOrigin = e(["source_crawl", "web_discovery", "manual", "report"] as const);

export const ReportStatus = e(["open", "resolved", "rejected"] as const);

export const TrackerStage = e([
  "saved", "preparing", "applied", "interview", "won", "rejected", "passed",
] as const);

export const ApplicationStatus = e([
  "drafting", "needs_input", "ready", "submitted", "archived",
] as const);

export const UserRole = e(["founder", "editor", "admin"] as const);

export const BillingProvider = e(["paystack", "stripe", "manual"] as const);

export const SubscriptionStatus = e([
  "active", "non_renewing", "past_due", "canceled", "incomplete",
] as const);

export const LimitKind = e(["boolean", "consumable", "storage"] as const);

export const ResetPeriod = e(["none", "calendar_month", "billing_period"] as const);

export const AiFeature = e([
  "website_analysis", "funding_match", "eligibility_explain",
  "application_draft", "extraction", "discovery",
] as const);

export type OpportunityType = (typeof OpportunityType.values)[number];
export type VerificationStatus = (typeof VerificationStatus.values)[number];
export type ExpirationStatus = (typeof ExpirationStatus.values)[number];
export type VisibilityStatus = (typeof VisibilityStatus.values)[number];
export type VerificationCheck = (typeof VerificationCheck.values)[number];
export type StartupStage = (typeof StartupStage.values)[number];
export type RevenueBand = (typeof RevenueBand.values)[number];
export type FactStatus = (typeof FactStatus.values)[number];
export type WindowStatus = (typeof WindowStatus.values)[number];
export type FeeStatus = (typeof FeeStatus.values)[number];
export type DeliveryFormat = (typeof DeliveryFormat.values)[number];
export type ApplyPathKind = (typeof ApplyPathKind.values)[number];
export type AmountKind = (typeof AmountKind.values)[number];
export type ConstraintKind = (typeof ConstraintKind.values)[number];
export type OpportunityFlag = (typeof OpportunityFlag.values)[number];
export type SourceKind = (typeof SourceKind.values)[number];
export type CandidateStatus = (typeof CandidateStatus.values)[number];
export type CandidateOrigin = (typeof CandidateOrigin.values)[number];
export type ReportStatus = (typeof ReportStatus.values)[number];
export type TrackerStage = (typeof TrackerStage.values)[number];
export type ApplicationStatus = (typeof ApplicationStatus.values)[number];
export type UserRole = (typeof UserRole.values)[number];
export type BillingProvider = (typeof BillingProvider.values)[number];
export type SubscriptionStatus = (typeof SubscriptionStatus.values)[number];
export type LimitKind = (typeof LimitKind.values)[number];
export type ResetPeriod = (typeof ResetPeriod.values)[number];
export type AiFeature = (typeof AiFeature.values)[number];
