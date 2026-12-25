import { z } from "zod";
import {
  AmountKind, ApplyPathKind, ConstraintKind, DeliveryFormat, FeeStatus, OpportunityType, StartupStage, WindowStatus,
} from "@tvn/shared";
import { normalizeForMatch } from "./html-text";
import type { OpportunityFormDefaults } from "./form-defaults";

/**
 * What the AI must return for one page. Every field carries the exact words it came from
 * ("quote") and how sure the AI is. Missing values are "" or [] (no nulls), which keeps the
 * schema simple for structured outputs. Nothing here is shown to founders: a person reviews it.
 */

export const Confidence = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof Confidence>;

const field = <T extends z.ZodType>(value: T) =>
  z.object({
    value,
    quote: z.string().describe("Exact words copied from the page that support the value, or \"\" if none."),
    confidence: Confidence,
  });

const str = (description: string) => field(z.string().describe(description));
const list = <T extends z.ZodType>(item: T, description: string) => field(z.array(item).describe(description));
const yesNo = z.enum(["yes", "no", "unknown"]);

export const ExtractionSchema = z.object({
  is_funding_opportunity: z.boolean().describe("True if this page describes one specific funding opportunity founders can apply to or be considered for."),
  title: str("Name of the programme or call, e.g. \"Tony Elumelu Foundation Entrepreneurship Programme 2027\"."),
  organization_name: str("Who runs or funds it."),
  type: field(OpportunityType.schema),
  summary: str("1–3 plain-language sentences in your own words (not copied). Quote the key sentence it is based on."),
  official_url: str("The most official page for this opportunity (often this page). \"\" if unsure."),
  apply_url: str("Full link where people apply, from the page's links. \"\" if none is shown."),
  apply_path: field(ApplyPathKind.schema),
  window_status: field(WindowStatus.schema),
  is_rolling: field(yesNo),
  opens_at: str("When applications open, as YYYY-MM-DD or YYYY-MM-DDTHH:MM (local time of the funder). \"\" if not stated."),
  deadline: str("When applications close, as YYYY-MM-DD or YYYY-MM-DDTHH:MM (local time as written). \"\" if not stated."),
  deadline_timezone: str("IANA time zone the deadline is written in, e.g. \"Africa/Lagos\" for WAT, \"UTC\" for GMT. \"\" if not stated."),
  amount_min: str("Smallest amount as digits only, e.g. \"5000\". \"\" if not stated."),
  amount_max: str("Largest amount as digits only. If one amount is given, put it here and in amount_min. \"\" if not stated."),
  currency: str("ISO 4217 code such as USD, GHS, NGN, EUR. \"\" if not stated."),
  amount_kind: field(AmountKind.schema),
  amount_note: str("Short note on the money if it needs one, e.g. \"plus mentoring and training\". \"\" if none."),
  equity_percent: str("Equity taken, digits only, e.g. \"7\". \"0\" only if the page says no equity. \"\" if not stated."),
  fee: field(FeeStatus.schema),
  format: field(DeliveryFormat.schema),
  city: str("City where it takes place, if in person. \"\" otherwise."),
  country_iso2: str("ISO 3166 alpha-2 code of the country where it takes place, if in person. \"\" otherwise."),
  eligible_countries: list(z.string(), "ISO 3166 alpha-2 codes of countries whose founders may apply. [] if not limited to a list."),
  eligible_regions: list(z.enum(["global", "africa", "west_africa", "north_africa", "east_africa", "central_africa", "southern_africa", "ecowas", "eac", "sadc"]), "Regions whose founders may apply. [] if not stated."),
  stages: list(StartupStage.schema, "Startup stages that may apply. [] if not stated."),
  sectors: list(z.string(), "Sector slugs from the list given in the instructions. [] if any sector."),
  requirements: z.array(z.object({
    kind: ConstraintKind.schema,
    text: z.string().describe("The requirement in a short plain sentence."),
    quote: z.string().describe("Exact words from the page."),
    is_hard: z.boolean().describe("True if applicants who don't meet it are excluded."),
  })).describe("Each eligibility requirement stated on the page."),
  possibly_expired: z.boolean().describe("True if the page suggests this round is over or the dates are from a past year."),
  missing_fields: z.array(z.string()).describe("Names of important fields the page does not state (e.g. deadline, amount_max, apply_url)."),
  notes_for_editor: z.string().describe("Anything the human checker should know, e.g. conflicting dates. \"\" if nothing."),
});

export type Extraction = z.infer<typeof ExtractionSchema>;

/** Fields that carry {value, quote, confidence}; used by the review screen and quote checks. */
export const FIELD_KEYS = [
  "title", "organization_name", "type", "summary", "official_url", "apply_url", "apply_path", "window_status",
  "is_rolling", "opens_at", "deadline", "deadline_timezone", "amount_min", "amount_max", "currency", "amount_kind",
  "amount_note", "equity_percent", "fee", "format", "city", "country_iso2", "eligible_countries", "eligible_regions",
  "stages", "sectors",
] as const satisfies readonly (keyof Extraction)[];
export type FieldKey = (typeof FIELD_KEYS)[number];

export const FIELD_LABELS: Record<FieldKey, string> = {
  title: "Title", organization_name: "Funder", type: "Type", summary: "Summary", official_url: "Official page",
  apply_url: "Apply link", apply_path: "How to apply", window_status: "Window", is_rolling: "Rolling",
  opens_at: "Opens", deadline: "Deadline", deadline_timezone: "Deadline time zone", amount_min: "Amount (min)",
  amount_max: "Amount (max)", currency: "Currency", amount_kind: "Kind of money", amount_note: "Amount note",
  equity_percent: "Equity %", fee: "Application fee", format: "Format", city: "City", country_iso2: "Country",
  eligible_countries: "Eligible countries", eligible_regions: "Eligible regions", stages: "Stages", sectors: "Sectors",
};

// ─────────────────────────────────────────────────────────────
// Quote checks: the AI must not invent evidence.
// ─────────────────────────────────────────────────────────────

/** For each field (and requirement) with a quote: was that quote found word for word on the page? */
export function checkQuotes(extraction: Extraction, pageText: string): Record<string, boolean> {
  const hay = normalizeForMatch(pageText);
  const hayNoLinks = normalizeForMatch(pageText.replace(/\s*<(?:https?|mailto):[^>]+>/g, ""));
  const found = (q: string) => {
    const n = normalizeForMatch(q).replace(/^["'…. ]+|["'…. ]+$/g, "");
    if (n.length < 3) return false;
    return hay.includes(n) || hayNoLinks.includes(n);
  };
  const out: Record<string, boolean> = {};
  for (const key of FIELD_KEYS) {
    const q = extraction[key].quote;
    if (q.trim()) out[key] = found(q);
  }
  extraction.requirements.forEach((r, i) => {
    if (r.quote.trim()) out[`requirements.${i}`] = found(r.quote);
  });
  return out;
}

// ─────────────────────────────────────────────────────────────
// Turning a reviewed extraction into form defaults.
// ─────────────────────────────────────────────────────────────

export type ReferenceCodes = {
  countries: readonly string[];
  regions: readonly string[];
  sectors: readonly string[];
  currencies: readonly string[];
  timeZones?: readonly string[];
};

const digits = (s: string) => {
  const cleaned = s.replace(/[, _]/g, "").trim();
  return /^\d+(\.\d+)?$/.test(cleaned) ? cleaned : "";
};

/** "2027-03-31" → "2027-03-31T23:59"; "2027-03-31T17:00" stays. Anything else → "". */
export function toLocalDateTime(s: string, endOfDay: boolean): string {
  const t = s.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return `${t}T${endOfDay ? "23:59" : "00:00"}`;
  const m = t.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}` : "";
}

const isTz = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz.length > 0;
  } catch {
    return false;
  }
};

const upper = (s: string) => s.trim().toUpperCase();

/**
 * Form defaults for "Create a draft from this". Only well-formed values are copied;
 * codes are kept only if they exist in our reference data. Organisation goes in as a new name
 * unless it matches one we have (the caller passes known organisations).
 */
export function extractionToFormDefaults(
  e: Extraction,
  ref: ReferenceCodes,
  organizations: readonly { id: string; name: string }[] = [],
): OpportunityFormDefaults & { organization_name?: string } {
  const inSet = (set: readonly string[]) => (v: string) => set.includes(v);
  const orgName = e.organization_name.value.trim();
  const org = orgName ? organizations.find((o) => o.name.toLowerCase() === orgName.toLowerCase()) : undefined;
  const tz = e.deadline_timezone.value.trim();
  const currency = upper(e.currency.value);
  const country = upper(e.country_iso2.value);
  const url = (s: string) => (/^https?:\/\/\S+\.\S+/i.test(s.trim()) ? s.trim() : null);
  const rolling = e.is_rolling.value === "yes";

  return {
    title: e.title.value.trim().slice(0, 200),
    type: e.type.value,
    organization_id: org?.id ?? null,
    organization_name: org ? undefined : orgName.slice(0, 200) || undefined,
    summary: e.summary.value.trim().slice(0, 2000) || null,
    official_url: url(e.official_url.value),
    apply_url: url(e.apply_url.value),
    apply_path: e.apply_path.value,
    window_status: rolling && e.window_status.value === "unknown" ? "rolling" : e.window_status.value,
    is_rolling: rolling,
    opens_local: toLocalDateTime(e.opens_at.value, false),
    deadline_local: toLocalDateTime(e.deadline.value, true),
    deadline_tz: isTz(tz) ? tz : null,
    amount_min: digits(e.amount_min.value),
    amount_max: digits(e.amount_max.value),
    currency: ref.currencies.includes(currency) ? currency : null,
    amount_kind: e.amount_kind.value,
    amount_note: e.amount_note.value.trim().slice(0, 300) || null,
    equity_percent: digits(e.equity_percent.value),
    equity_stated: digits(e.equity_percent.value) !== "",
    fee: e.fee.value,
    format: e.format.value,
    city: e.city.value.trim().slice(0, 120) || null,
    country_iso2: ref.countries.includes(country) ? country : null,
    eligible_country_iso2: [...new Set(e.eligible_countries.value.map(upper))].filter(inSet(ref.countries)),
    eligible_region_codes: [...new Set(e.eligible_regions.value)].filter(inSet(ref.regions)),
    stages: [...new Set(e.stages.value)],
    sector_slugs: [...new Set(e.sectors.value.map((s) => s.trim().toLowerCase()))].filter(inSet(ref.sectors)),
  };
}

// ─────────────────────────────────────────────────────────────
// Cost
// ─────────────────────────────────────────────────────────────

/** USD per million tokens. Claude Opus 5.6 list prices (cache write 1.25× input, cache read $0.20). */
export const PRICES: Record<string, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  "claude-opus-5-6": { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  "claude-opus-4-8": { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.5 },
};

export type TokenUsage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };

export function estimateCostUsd(model: string, u: TokenUsage): number {
  const p = PRICES[model] ?? PRICES["claude-opus-5-6"]!;
  const cost =
    (u.input_tokens * p.input +
      u.output_tokens * p.output +
      (u.cache_creation_input_tokens ?? 0) * p.cacheWrite +
      (u.cache_read_input_tokens ?? 0) * p.cacheRead) / 1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

/** AI requirements → rows for eligibility_requirements (validated; bad items dropped). */
export function parseCandidateRequirements(extracted: unknown): { kind: string; value: string; quote: string | null; is_hard: boolean }[] {
  const parsed = ExtractionSchema.shape.requirements.safeParse((extracted as { requirements?: unknown } | null)?.requirements);
  if (!parsed.success) return [];
  return parsed.data
    .filter((r) => r.text.trim())
    .slice(0, 30)
    .map((r) => ({ kind: r.kind, value: r.text.trim().slice(0, 500), quote: r.quote.trim().slice(0, 2000) || null, is_hard: r.is_hard }));
}
