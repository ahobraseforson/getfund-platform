import type { VerificationCheck } from "@tvn/shared";

/**
 * What each of the six verification checks covers (mirrors opportunity_check_value()
 * in the M4 migration), and how to describe the current values to the verifier.
 */
export type CheckSubject = {
  official_url: string | null;
  apply_url: string | null;
  apply_path: string;
  amount_min: number | string | null;
  amount_max: number | string | null;
  currency: string | null;
  amount_kind: string;
  amount_note: string | null;
  equity_percent: number | string | null;
  equity_stated: boolean;
  fee: string;
  deadline: string | null;
  deadline_tz: string | null;
  opens_at: string | null;
  is_rolling: boolean;
  window_status: string;
  stages: string[];
  sector_slugs: string[];
  eligible_country_iso2: string[];
  eligible_region_codes: string[];
  requirementCount: number;
};

export const CHECKS: { key: VerificationCheck; label: string; question: string; publishRequired: boolean }[] = [
  { key: "official_source", label: "Official source", question: "Is this the funder's own official page for this opportunity?", publishRequired: true },
  { key: "application_deadline", label: "Deadline", question: "Do the deadline, time zone and window match the official page?", publishRequired: true },
  { key: "application_url", label: "Apply link", question: "Does this link (or method) actually lead to the application?", publishRequired: true },
  { key: "funding_amount", label: "Amount", question: "Do the amount, currency, equity and fees match the official page?", publishRequired: false },
  { key: "eligibility_requirements", label: "Eligibility", question: "Do the stages, sectors and listed requirements match?", publishRequired: false },
  { key: "geographic_restrictions", label: "Where", question: "Do the eligible countries and regions match?", publishRequired: false },
];

const n = (v: number | string | null) => (v === null || v === "" ? null : Number(v));

function fmtMoney(v: number | string | null, currency: string | null) {
  const x = n(v);
  if (x === null) return null;
  return `${currency ?? ""} ${x.toLocaleString("en-GB", { maximumFractionDigits: 2 })}`.trim();
}

function fmtDate(iso: string | null, tz: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: tz ?? "Africa/Accra", timeZoneName: "short",
  }).format(new Date(iso));
}

const list = (xs: string[], empty: string) => (xs.length ? xs.join(", ") : empty);

/** Lines describing the current values covered by a check. `null` value = missing. */
export function describeCheck(check: VerificationCheck, o: CheckSubject): { label: string; value: string | null }[] {
  switch (check) {
    case "official_source":
      return [{ label: "Official page", value: o.official_url }];
    case "application_url":
      return [
        { label: "Apply link", value: o.apply_url },
        { label: "How to apply", value: o.apply_path === "unknown" ? null : o.apply_path.replace(/_/g, " ") },
      ];
    case "application_deadline":
      return [
        { label: "Deadline", value: fmtDate(o.deadline, o.deadline_tz) ?? (o.is_rolling ? "Rolling (no fixed deadline)" : null) },
        { label: "Opens", value: fmtDate(o.opens_at, o.deadline_tz) ?? "—" },
        { label: "Window", value: o.window_status === "unknown" ? null : o.window_status },
      ];
    case "funding_amount": {
      const min = fmtMoney(o.amount_min, o.currency);
      const max = fmtMoney(o.amount_max, o.currency);
      const amount = min && max ? `${min} – ${max}` : max ? `Up to ${max}` : min ? `From ${min}` : null;
      return [
        { label: "Amount", value: amount ?? (o.amount_note ? `(${o.amount_note})` : null) },
        { label: "Kind", value: o.amount_kind === "unknown" ? null : o.amount_kind.replace(/_/g, " ") },
        { label: "Equity", value: n(o.equity_percent) !== null ? `${n(o.equity_percent)}%` : o.equity_stated ? "None (stated)" : "Not stated" },
        { label: "Fee to apply", value: o.fee === "unknown" ? null : o.fee },
      ];
    }
    case "eligibility_requirements":
      return [
        { label: "Stages", value: list(o.stages.map((s) => s.replace(/_/g, " ")), "Any stage") },
        { label: "Sectors", value: list(o.sector_slugs, "Any sector") },
        { label: "Other requirements", value: o.requirementCount ? `${o.requirementCount} listed below` : "None listed" },
      ];
    case "geographic_restrictions":
      return [
        { label: "Countries", value: list(o.eligible_country_iso2, "—") },
        { label: "Regions", value: list(o.eligible_region_codes.map((r) => r.replace(/_/g, " ")), "—") },
      ];
  }
}

export type CheckState = "confirmed" | "changed" | "unchecked";

/** confirmed = valid now; changed = was confirmed but the value has since changed. */
export function checkState(check: VerificationCheck, validChecks: string[], recordedChecks: string[]): CheckState {
  if (validChecks.includes(check)) return "confirmed";
  if (recordedChecks.includes(check)) return "changed";
  return "unchecked";
}
