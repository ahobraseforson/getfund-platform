import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { CATEGORIES, categoryBySlug, type CategorySlug } from "./format";

/**
 * Public catalogue reads. They run as an anonymous visitor (RLS shows only listed,
 * publish-ready opportunities) and are cached for a few minutes. Admin publish actions
 * refresh the "opportunities" tag so changes appear quickly.
 */

export const OPPORTUNITIES_TAG = "opportunities";

const CARD_COLUMNS =
  "id, slug, type, title, summary, verification_status, verified_checks, expiration_status, window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, eligible_country_iso2, eligible_region_codes, last_verified_at, last_verified_by, organizations(name)";

export type OpportunityCard = {
  id: string;
  slug: string;
  type: string;
  title: string;
  summary: string | null;
  verification_status: string;
  verified_checks: string[];
  expiration_status: string;
  window_status: string;
  opens_at: string | null;
  deadline: string | null;
  deadline_tz: string | null;
  is_rolling: boolean;
  amount_min: number | null;
  amount_max: number | null;
  currency: string | null;
  eligible_country_iso2: string[];
  eligible_region_codes: string[];
  last_verified_at: string | null;
  /** True once a person (not only AI research) has confirmed the checks. */
  reviewed_by_person: boolean;
  organizations: { name: string } | null;
};

/** Replace the verifier's user id with a yes/no, so no account ids leave the server. */
function withReviewFlag<T extends { last_verified_by?: string | null }>(row: T): Omit<T, "last_verified_by"> & { reviewed_by_person: boolean } {
  const { last_verified_by, ...rest } = row;
  return { ...rest, reviewed_by_person: last_verified_by != null };
}

export type CatalogStats = {
  total: number;
  open: number;
  byCategory: Record<CategorySlug, { total: number; open: number }>;
  countries: number;
  /** ISO time the numbers were computed. */
  asOf: string;
};

export async function getCatalogStats(): Promise<CatalogStats> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OPPORTUNITIES_TAG);

  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.slug, { total: 0, open: 0 }])) as CatalogStats["byCategory"];
  const empty = { total: 0, open: 0, byCategory, countries: 0, asOf: new Date().toISOString() };
  const sb = createSupabasePublicClient();
  if (!sb) return empty;
  const { data } = await sb.from("opportunities").select("type, expiration_status, eligible_country_iso2").limit(20000);
  if (!data) return empty;

  const countries = new Set<string>();
  let open = 0;
  for (const row of data) {
    const isOpen = row.expiration_status !== "expired";
    if (isOpen) open++;
    for (const c of row.eligible_country_iso2 ?? []) countries.add(c);
    const cat = CATEGORIES.find((c) => (c.types as readonly string[]).includes(row.type));
    if (cat) {
      byCategory[cat.slug].total++;
      if (isOpen) byCategory[cat.slug].open++;
    }
  }
  return { total: data.length, open, byCategory, countries: countries.size, asOf: new Date().toISOString() };
}

export type DirectoryQuery = {
  category?: string;
  country?: string;
  q?: string;
  /** "open" (default) hides closed listings; "all" shows them too. */
  status?: "open" | "all";
  page?: number;
};

export const PAGE_SIZE = 24;

export async function listOpportunities(query: DirectoryQuery): Promise<{ items: OpportunityCard[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OPPORTUNITIES_TAG);

  const sb = createSupabasePublicClient();
  if (!sb) return { items: [], total: 0 };

  let req = sb.from("opportunities").select(CARD_COLUMNS, { count: "exact" });
  const category = categoryBySlug(query.category);
  if (category) req = req.in("type", [...category.types]);
  if (query.status !== "all") req = req.neq("expiration_status", "expired");
  const q = query.q?.trim().slice(0, 100);
  if (q) req = req.textSearch("search", q, { type: "websearch", config: "english" });

  const country = query.country && /^[A-Z]{2}$/.test(query.country) ? query.country : null;
  if (country) {
    const { data: c } = await sb.from("countries").select("region_codes").eq("iso2", country).maybeSingle();
    const regions = ["global", ...(c?.region_codes ?? [])].map((r) => r.replace(/[^a-z_]/g, "")).join(",");
    req = req.or(
      `eligible_country_iso2.cs.{${country}},eligible_region_codes.ov.{${regions}},and(eligible_country_iso2.eq.{},eligible_region_codes.eq.{})`,
    );
  }

  const page = Math.max(1, Math.min(query.page ?? 1, 500));
  const { data, count } = await req
    .order("featured_rank", { ascending: true, nullsFirst: false })
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("published_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return { items: (data ?? []).map((r) => withReviewFlag(r as { last_verified_by: string | null })) as unknown as OpportunityCard[], total: count ?? 0 };
}

/** A few open listings for the home page: featured first, then closing soonest. */
export async function listHighlights(limit = 6): Promise<OpportunityCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OPPORTUNITIES_TAG);
  const { items } = await listOpportunities({ status: "open" });
  return items.slice(0, limit);
}

export type OpportunityDetail = OpportunityCard & {
  summary_is_ai: boolean;
  official_url: string | null;
  apply_url: string | null;
  apply_path: string;
  amount_note: string | null;
  amount_kind: string;
  equity_percent: number | null;
  equity_stated: boolean;
  fee: string;
  format: string;
  city: string | null;
  country_iso2: string | null;
  languages: string[];
  stages: string[];
  sector_slugs: string[];
  published_at: string | null;
  updated_at: string;
  organizations: { name: string; website: string | null } | null;
  eligibility_requirements: { kind: string; value: unknown; quote: string | null; is_hard: boolean; position: number }[];
  opportunity_sources: { url: string; is_primary: boolean }[];
};

export async function getOpportunityBySlug(slug: string): Promise<OpportunityDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OPPORTUNITIES_TAG);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const sb = createSupabasePublicClient();
  if (!sb) return null;
  const { data } = await sb.from("opportunities")
    .select(`${CARD_COLUMNS.replace("organizations(name)", "organizations(name, website)")}, summary_is_ai, official_url, apply_url, apply_path, amount_note, amount_kind, equity_percent, equity_stated, fee, format, city, country_iso2, languages, stages, sector_slugs, published_at, updated_at, eligibility_requirements(kind, value, quote, is_hard, position), opportunity_sources(url, is_primary)`)
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const d = withReviewFlag(data as unknown as OpportunityDetail & { last_verified_by: string | null }) as unknown as OpportunityDetail;
  d.eligibility_requirements = [...(d.eligibility_requirements ?? [])].sort((a, b) => a.position - b.position);
  return d;
}

export async function listRelated(id: string, type: string, limit = 3): Promise<OpportunityCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OPPORTUNITIES_TAG);
  const sb = createSupabasePublicClient();
  if (!sb) return [];
  const category = CATEGORIES.find((c) => (c.types as readonly string[]).includes(type));
  const { data } = await sb.from("opportunities").select(CARD_COLUMNS)
    .in("type", category ? [...category.types] : [type])
    .neq("id", id)
    .neq("expiration_status", "expired")
    .order("deadline", { ascending: true, nullsFirst: false })
    .limit(limit);
  return (data ?? []).map((r) => withReviewFlag(r as { last_verified_by: string | null })) as unknown as OpportunityCard[];
}

export type PublicReference = {
  /** Every country (funders can be based anywhere). */
  countries: { iso2: string; name: string; is_launch_market: boolean; region_codes: string[] }[];
  /** African countries only: where founders on the site are based. Launch markets first. */
  founderCountries: { iso2: string; name: string; is_launch_market: boolean; region_codes: string[] }[];
  regions: { code: string; name: string }[];
  sectors: { slug: string; name: string }[];
};

export async function getPublicReference(): Promise<PublicReference> {
  "use cache";
  cacheLife("days");
  const sb = createSupabasePublicClient();
  if (!sb) return { countries: [], founderCountries: [], regions: [], sectors: [] };
  const [countries, regions, sectors] = await Promise.all([
    sb.from("countries").select("iso2, name, is_launch_market, region_codes").order("name"),
    sb.from("regions").select("code, name").order("name"),
    sb.from("sectors").select("slug, name").order("name"),
  ]);
  const all = countries.data ?? [];
  const african = all.filter((c) => (c.region_codes ?? []).includes("africa"));
  const founderCountries = [...african.filter((c) => c.is_launch_market), ...african.filter((c) => !c.is_launch_market)];
  return { countries: all, founderCountries, regions: regions.data ?? [], sectors: sectors.data ?? [] };
}

/** Every listed slug, for the sitemap. */
export async function listSitemapEntries(): Promise<{ slug: string; updated_at: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OPPORTUNITIES_TAG);
  const sb = createSupabasePublicClient();
  if (!sb) return [];
  const { data } = await sb.from("opportunities").select("slug, updated_at").limit(20000);
  return data ?? [];
}
