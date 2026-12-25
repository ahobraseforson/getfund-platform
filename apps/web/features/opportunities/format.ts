import type { OpportunityType, StartupStage, VerificationCheck } from "@tvn/shared";

/** Public directory categories. Each groups one or more opportunity types. */
export const CATEGORIES = [
  { slug: "grants", label: "Grants", singular: "Grant", types: ["grant"], blurb: "Money you don't pay back, from foundations, governments and development funders." },
  { slug: "accelerators", label: "Accelerators", singular: "Accelerator", types: ["accelerator", "incubator"], blurb: "Programmes that take teams at your stage, often with funding, mentors and investor access." },
  { slug: "competitions", label: "Competitions", singular: "Competition", types: ["competition", "prize"], blurb: "Pitch competitions and prizes, usually with no equity taken." },
  { slug: "fellowships", label: "Fellowships", singular: "Fellowship", types: ["fellowship", "program"], blurb: "Fellowships and founder programmes for training, networks and support." },
  { slug: "investors", label: "Investors", singular: "Investor", types: ["investor"], blurb: "Funds and angel networks that back early-stage African startups." },
  { slug: "loans", label: "Loans", singular: "Loan", types: ["loan"], blurb: "Startup and small-business loans, including government-backed schemes." },
] as const satisfies readonly { slug: string; label: string; singular: string; types: readonly OpportunityType[]; blurb: string }[];

export type Category = (typeof CATEGORIES)[number];
export type CategorySlug = Category["slug"];

export function categoryBySlug(slug: string | undefined | null): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function categoryOfType(type: string): Category | undefined {
  return CATEGORIES.find((c) => (c.types as readonly string[]).includes(type));
}

export const TYPE_LABELS: Record<OpportunityType, string> = {
  grant: "Grant", accelerator: "Accelerator", incubator: "Incubator", competition: "Competition", fellowship: "Fellowship",
  investor: "Investor", loan: "Loan", prize: "Prize", program: "Programme", other: "Opportunity",
};

export const STAGE_LABELS: Record<StartupStage, string> = {
  idea: "Idea", pre_seed: "Pre-seed", seed: "Seed", series_a: "Series A", series_b_plus: "Series B+",
};

const number = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 0 });

/** "GHS 5,000 – 50,000", "Up to USD 100,000", "From NGN 1,000,000", or null when no amount is set. */
export function formatAmount(min: number | string | null, max: number | string | null, currency: string | null): string | null {
  const lo = min === null || min === "" ? null : Number(min);
  const hi = max === null || max === "" ? null : Number(max);
  const code = currency ?? "";
  const pre = code ? `${code} ` : "";
  if (lo !== null && hi !== null) return lo === hi ? `${pre}${number(hi)}` : `${pre}${number(lo)} – ${number(hi)}`;
  if (hi !== null) return `Up to ${pre}${number(hi)}`;
  if (lo !== null) return `From ${pre}${number(lo)}`;
  return null;
}

const TZ_NAMES: Record<string, string> = {
  "Africa/Accra": "Accra time (GMT)", "Africa/Lagos": "Lagos time (WAT)", "Africa/Nairobi": "Nairobi time (EAT)",
  "Africa/Johannesburg": "Johannesburg time (SAST)", "Africa/Cairo": "Cairo time", "Africa/Casablanca": "Casablanca time",
  "Africa/Kigali": "Kigali time (CAT)", "UTC": "UTC", "Europe/London": "London time", "Europe/Paris": "Paris time",
  "America/New_York": "New York time", "America/Los_Angeles": "California time",
};

/** "31 Mar 2027" in the deadline's own time zone. */
export function formatDate(iso: string, timeZone = "Africa/Accra"): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone }).format(new Date(iso));
}

/** "31 Mar 2027, 17:00 Lagos time (WAT)"; the time is left out when it's the end of the day. */
export function formatDeadline(iso: string, timeZone: string | null): string {
  const tz = timeZone || "Africa/Accra";
  const date = formatDate(iso, tz);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(iso));
  const zone = TZ_NAMES[tz] ?? tz.replace(/_/g, " ");
  return time === "23:59" || time === "00:00" ? `${date} (${zone})` : `${date}, ${time} ${zone}`;
}

/** Short card label for when to apply. */
export function windowLabel(o: { deadline: string | null; deadline_tz: string | null; is_rolling: boolean; window_status: string; opens_at: string | null }): string {
  if (o.deadline) return `Closes ${formatDate(o.deadline, o.deadline_tz ?? undefined)}`;
  if (o.is_rolling || o.window_status === "rolling") return "Rolling: apply any time";
  if (o.window_status === "upcoming" && o.opens_at) return `Opens ${formatDate(o.opens_at, o.deadline_tz ?? undefined)}`;
  if (o.window_status === "upcoming") return "Opening soon";
  return "Deadline not announced";
}

/** Which public fields a person has confirmed. Unconfirmed ones get a "Not confirmed" marker. */
export function confirmedFields(checks: readonly string[]) {
  const has = (c: VerificationCheck) => checks.includes(c);
  return {
    source: has("official_source"),
    amount: has("funding_amount"),
    deadline: has("application_deadline"),
    eligibility: has("eligibility_requirements"),
    geography: has("geographic_restrictions"),
    applyUrl: has("application_url"),
  };
}

/** "Côte d'Ivoire" -> "cote-d-ivoire": URL-safe country names for /opportunities/country/[slug]. */
export function countrySlug(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Filters for a directory view. */
export type DirectoryFilters = { category?: string; country?: string; q?: string; status?: "open" | "all"; page?: number };

/**
 * The address for a directory view. A single filter gets its own page
 * (/opportunities/type/grants, /opportunities/country/ghana); combinations use query strings.
 */
export function directoryHref(f: DirectoryFilters, countryName?: (iso2: string) => string | undefined): string {
  const params = new URLSearchParams();
  const name = f.country ? countryName?.(f.country) : undefined;
  let path = "/opportunities";
  if (f.category && !f.country) path = `/opportunities/type/${f.category}`;
  else if (f.country && !f.category && name) path = `/opportunities/country/${countrySlug(name)}`;
  else {
    if (f.category) params.set("category", f.category);
    if (f.country) params.set("country", f.country);
  }
  if (f.q) params.set("q", f.q);
  if (f.status === "all") params.set("status", "all");
  if (f.page && f.page > 1) params.set("page", String(f.page));
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function humanize(s: string): string {
  return s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

/** Safe JSON for <script type="application/ld+json">. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
