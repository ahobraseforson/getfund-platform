import { z } from "zod";
import { RevenueBand, StartupStage } from "@tvn/shared";

/**
 * The founder's startup profile: answer choices, validation and "what's still missing".
 * Pure: shared by the onboarding flow (client), the profile form and the server actions.
 */

export const STAGE_OPTIONS: { value: StartupStage; label: string; hint: string }[] = [
  { value: "idea", label: "Idea", hint: "Working out the problem and the solution" },
  { value: "pre_seed", label: "Building", hint: "Building a first version, few or no customers yet" },
  { value: "seed", label: "Early customers", hint: "Selling or piloting, looking for growth" },
  { value: "series_a", label: "Growing", hint: "Clear revenue and a team, raising a bigger round" },
  { value: "series_b_plus", label: "Scaling", hint: "Expanding to new markets" },
];

export const NEED_OPTIONS = [
  { value: "grant", label: "Grants", hint: "Money you don't pay back" },
  { value: "investment", label: "Investment", hint: "Money for equity or a SAFE" },
  { value: "accelerator", label: "Accelerators", hint: "Programmes with support and often funding" },
  { value: "competition", label: "Competitions and prizes", hint: "Pitch for prize money" },
  { value: "loan", label: "Loans", hint: "Money you repay, often low-interest" },
  { value: "fellowship", label: "Fellowships", hint: "Support for you as a founder" },
  { value: "credits", label: "Cloud and software credits", hint: "Free tools and hosting" },
  { value: "mentorship", label: "Mentorship", hint: "Advice from people who've done it" },
] as const;
export type Need = (typeof NEED_OPTIONS)[number]["value"];

export const TRAIT_OPTIONS = [
  { value: "woman_led", label: "Woman-led" },
  { value: "youth_led", label: "Youth-led (founders under 35)" },
  { value: "student", label: "Student founders" },
  { value: "diaspora", label: "Diaspora founders" },
] as const;
export type Trait = (typeof TRAIT_OPTIONS)[number]["value"];

export const REVENUE_OPTIONS: { value: RevenueBand; label: string }[] = [
  { value: "none", label: "No revenue yet" },
  { value: "under_10k", label: "Under USD 10,000 a year" },
  { value: "10k_100k", label: "USD 10,000 – 100,000" },
  { value: "100k_1m", label: "USD 100,000 – 1 million" },
  { value: "over_1m", label: "Over USD 1 million" },
];

export const MAX_SECTORS = 5;

/** "Any sector" describes listings, not startups, so founders don't pick it. */
export function founderSectors<T extends { slug: string }>(sectors: readonly T[]): T[] {
  return sectors.filter((s) => s.slug !== "sector-agnostic");
}

/** "acme.com", "http://acme.com/" → "https://acme.com". Null when empty; throws when not a web address. */
export function normalizeWebsite(raw: string | null | undefined): string | null {
  const t = (raw ?? "").trim();
  if (!t) return null;
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  let u: URL;
  try {
    u = new URL(withScheme);
  } catch {
    throw new Error("That doesn't look like a website address.");
  }
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) throw new Error("That doesn't look like a website address.");
  const path = u.pathname === "/" ? "" : u.pathname.replace(/\/$/, "");
  return `https://${u.hostname.toLowerCase()}${path}`;
}

const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => v || null).nullable().optional();

export const ProfileSchema = z.object({
  website: z.string().trim().max(300).nullable().optional()
    .transform((v, ctx) => {
      try {
        return normalizeWebsite(v);
      } catch (e) {
        ctx.addIssue({ code: "custom", message: (e as Error).message });
        return z.NEVER;
      }
    }),
  idea_text: optionalText(2000),
  name: z.string().trim().min(1, "Add your startup's name.").max(120),
  one_liner: optionalText(200),
  stage: z.enum(StartupStage.values),
  country_iso2: z.string().regex(/^[A-Z]{2}$/, "Pick the country you're based in."),
  city: optionalText(80),
  is_incorporated: z.boolean(),
  registration_country: z.string().regex(/^[A-Z]{2}$/).nullable().optional(),
  founded_year: z.number().int().min(1990).max(2100).nullable().optional(),
  founder_count: z.number().int().min(1).max(20),
  team_size: z.number().int().min(1).max(100000).nullable().optional(),
  sector_slugs: z.array(z.string().min(1)).min(1, "Pick at least one sector.").max(MAX_SECTORS, `Pick up to ${MAX_SECTORS} sectors.`),
  needs: z.array(z.enum(NEED_OPTIONS.map((n) => n.value) as [Need, ...Need[]])).min(1, "Pick at least one kind of support."),
  revenue_band: z.enum(RevenueBand.values).nullable().optional(),
  founder_traits: z.array(z.enum(TRAIT_OPTIONS.map((t) => t.value) as [Trait, ...Trait[]])).default([]),
}).transform((p) => ({
  ...p,
  // Registered elsewhere only matters when incorporated; default to the home country.
  registration_country: p.is_incorporated ? (p.registration_country ?? p.country_iso2) : null,
  sector_slugs: [...new Set(p.sector_slugs)],
  needs: [...new Set(p.needs)],
  founder_traits: [...new Set(p.founder_traits)],
}));

export type ProfileInput = z.input<typeof ProfileSchema>;
export type Profile = z.output<typeof ProfileSchema>;
/** A partly-answered profile, as kept while onboarding. */
export type ProfileDraft = Partial<{ [K in keyof Profile]: Profile[K] | null }> & { no_website?: boolean };

/** The onboarding steps, in order. Each has a check for "answered". */
export const STEPS = [
  { key: "start", title: "Your website", done: (d: ProfileDraft) => Boolean(d.website) || (Boolean(d.no_website) && Boolean(d.idea_text?.trim())) },
  { key: "name", title: "Name", done: (d: ProfileDraft) => Boolean(d.name?.trim()) },
  { key: "stage", title: "Stage", done: (d: ProfileDraft) => Boolean(d.stage) },
  { key: "location", title: "Based in", done: (d: ProfileDraft) => Boolean(d.country_iso2) },
  { key: "company", title: "Company", done: (d: ProfileDraft) => typeof d.is_incorporated === "boolean" },
  { key: "team", title: "Team", done: (d: ProfileDraft) => typeof d.founder_count === "number" && d.founder_count >= 1 },
  { key: "sectors", title: "Sector", done: (d: ProfileDraft) => (d.sector_slugs?.length ?? 0) > 0 },
  { key: "needs", title: "What you need", done: (d: ProfileDraft) => (d.needs?.length ?? 0) > 0 },
  { key: "extras", title: "Extras", done: () => true }, // optional: revenue and founder traits
] as const;
export type StepKey = (typeof STEPS)[number]["key"];

/** The first step that still needs an answer, so founders only see what's missing. */
export function firstMissingStep(d: ProfileDraft): StepKey | "review" {
  return STEPS.find((s) => s.key !== "extras" && !s.done(d))?.key ?? "review";
}

/** Answered required steps out of all required steps, 0–100. */
export function progress(d: ProfileDraft): number {
  const required = STEPS.filter((s) => s.key !== "extras");
  return Math.round((required.filter((s) => s.done(d)).length / required.length) * 100);
}

/** The facts later features may quote, built from the founder's own answers. */
export function profileFacts(p: Profile, names: { country: (iso2: string) => string; sector: (slug: string) => string }) {
  const stage = STAGE_OPTIONS.find((s) => s.value === p.stage);
  const facts: { category: string; key: string; value: string }[] = [
    { category: "basics", key: "name", value: p.name },
    { category: "basics", key: "stage", value: stage ? `${stage.label}: ${stage.hint}` : p.stage },
    { category: "location", key: "based_in", value: [p.city, names.country(p.country_iso2)].filter(Boolean).join(", ") },
    { category: "company", key: "incorporated", value: p.is_incorporated ? `Yes, registered in ${names.country(p.registration_country ?? p.country_iso2)}` : "Not yet incorporated" },
    { category: "team", key: "founders", value: String(p.founder_count) },
    { category: "market", key: "sectors", value: p.sector_slugs.map(names.sector).join(", ") },
  ];
  if (p.website) facts.push({ category: "basics", key: "website", value: p.website });
  if (p.one_liner) facts.push({ category: "basics", key: "one_liner", value: p.one_liner });
  if (p.idea_text) facts.push({ category: "basics", key: "idea", value: p.idea_text });
  if (p.team_size) facts.push({ category: "team", key: "team_size", value: String(p.team_size) });
  if (p.founded_year) facts.push({ category: "company", key: "founded_year", value: String(p.founded_year) });
  if (p.revenue_band) facts.push({ category: "traction", key: "revenue", value: REVENUE_OPTIONS.find((r) => r.value === p.revenue_band)?.label ?? p.revenue_band });
  return facts;
}

/** A partly-answered draft as the save action expects it (the server validates it again). */
export function draftToInput(d: ProfileDraft): ProfileInput {
  return {
    website: d.no_website ? null : (d.website ?? null),
    idea_text: d.idea_text ?? null,
    name: d.name ?? "",
    one_liner: d.one_liner ?? null,
    stage: d.stage as ProfileInput["stage"],
    country_iso2: d.country_iso2 ?? "",
    city: d.city ?? null,
    is_incorporated: Boolean(d.is_incorporated),
    registration_country: d.registration_country ?? null,
    founded_year: d.founded_year ?? null,
    founder_count: d.founder_count ?? 1,
    team_size: d.team_size ?? null,
    sector_slugs: d.sector_slugs ?? [],
    needs: (d.needs ?? []) as ProfileInput["needs"],
    revenue_band: d.revenue_band ?? null,
    founder_traits: (d.founder_traits ?? []) as ProfileInput["founder_traits"],
  };
}
