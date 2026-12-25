import "server-only";
import { cache } from "react";
import type { ExpirationStatus, VerificationStatus } from "@tvn/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Staff-only reads for the admin data screens. RLS is the real guard; pages also call requireStaff(). */

export type ReferenceData = {
  countries: { iso2: string; name: string; region_codes: string[]; currency: string | null }[];
  regions: { code: string; name: string }[];
  sectors: { slug: string; name: string }[];
  currencies: { code: string; name: string }[];
  organizations: { id: string; name: string }[];
};

export const getReferenceData = cache(async (): Promise<ReferenceData> => {
  const sb = await createSupabaseServerClient();
  if (!sb) return { countries: [], regions: [], sectors: [], currencies: [], organizations: [] };
  const [countries, regions, sectors, currencies, organizations] = await Promise.all([
    sb.from("countries").select("iso2, name, region_codes, currency").order("name"),
    sb.from("regions").select("code, name").order("name"),
    sb.from("sectors").select("slug, name").order("name"),
    sb.from("currencies").select("code, name").order("code"),
    sb.from("organizations").select("id, name").order("name").limit(1000),
  ]);
  return {
    countries: countries.data ?? [],
    regions: regions.data ?? [],
    sectors: sectors.data ?? [],
    currencies: currencies.data ?? [],
    organizations: organizations.data ?? [],
  };
});

export type OpportunityListFilter = "all" | "drafts" | "recheck" | "public" | "blocked" | "archived";

export type OpportunityListItem = {
  id: string;
  title: string;
  type: string;
  verification_status: VerificationStatus;
  expiration_status: ExpirationStatus;
  visibility: "hidden" | "public";
  publish_ready: boolean;
  verified_checks: string[];
  deadline: string | null;
  updated_at: string;
  archived_at: string | null;
  organizations: { name: string } | null;
};

export async function listOpportunities(filter: OpportunityListFilter, q: string): Promise<OpportunityListItem[]> {
  const sb = await createSupabaseServerClient();
  if (!sb) return [];
  let req = sb
    .from("opportunities")
    .select("id, title, type, verification_status, expiration_status, visibility, publish_ready, verified_checks, deadline, updated_at, archived_at, organizations(name)")
    .order("updated_at", { ascending: false })
    .limit(200);

  if (filter === "archived") req = req.not("archived_at", "is", null);
  else req = req.is("archived_at", null);
  if (filter === "drafts") req = req.eq("visibility", "hidden");
  if (filter === "public") req = req.eq("visibility", "public").eq("publish_ready", true);
  if (filter === "blocked") req = req.eq("visibility", "public").eq("publish_ready", false);
  if (filter === "recheck") req = req.in("verification_status", ["needs_reverification", "partially_verified"]);
  if (q) req = req.ilike("title", `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);

  const { data } = await req;
  return (data ?? []) as unknown as OpportunityListItem[];
}

export async function countOpportunitiesByFilter(): Promise<Record<OpportunityListFilter, number>> {
  const sb = await createSupabaseServerClient();
  const zero = { all: 0, drafts: 0, recheck: 0, public: 0, blocked: 0, archived: 0 };
  if (!sb) return zero;
  const count = async (build: (r: ReturnType<typeof base>) => ReturnType<typeof base>) => (await build(base())).count ?? 0;
  const base = () => sb.from("opportunities").select("id", { count: "exact", head: true });
  const [all, drafts, recheck, pub, blocked, archived] = await Promise.all([
    count((r) => r.is("archived_at", null)),
    count((r) => r.is("archived_at", null).eq("visibility", "hidden")),
    count((r) => r.is("archived_at", null).in("verification_status", ["needs_reverification", "partially_verified"])),
    count((r) => r.is("archived_at", null).eq("visibility", "public").eq("publish_ready", true)),
    count((r) => r.is("archived_at", null).eq("visibility", "public").eq("publish_ready", false)),
    count((r) => r.not("archived_at", "is", null)),
  ]);
  return { all, drafts, recheck, public: pub, blocked, archived };
}

export type OpportunityDetail = Record<string, unknown> & {
  id: string;
  slug: string;
  title: string;
  type: string;
  summary: string | null;
  organization_id: string | null;
  official_url: string | null;
  apply_url: string | null;
  apply_path: string;
  verification_status: VerificationStatus;
  expiration_status: ExpirationStatus;
  visibility: "hidden" | "public";
  publish_ready: boolean;
  verified_checks: string[];
  window_status: string;
  opens_at: string | null;
  deadline: string | null;
  deadline_tz: string | null;
  is_rolling: boolean;
  amount_min: number | string | null;
  amount_max: number | string | null;
  currency: string | null;
  amount_kind: string;
  amount_note: string | null;
  equity_percent: number | string | null;
  equity_stated: boolean;
  fee: string;
  format: string;
  city: string | null;
  country_iso2: string | null;
  eligible_country_iso2: string[];
  eligible_region_codes: string[];
  stages: string[];
  sector_slugs: string[];
  flags: string[];
  last_verified_at: string | null;
  published_at: string | null;
  archived_at: string | null;
  updated_at: string;
  organizations: { id: string; name: string; website: string | null } | null;
};

export type Requirement = { id: string; kind: string; value: unknown; quote: string | null; is_hard: boolean; position: number };
export type VerificationRecord = { check_kind: string; verified_by: string | null; verified_at: string; source_url: string | null; note: string | null };
export type ChangeRecord = { id: number; field: string; old_value: unknown; new_value: unknown; changed_by: string | null; changed_at: string; reason: string | null };

export async function getOpportunityForStaff(id: string) {
  const sb = await createSupabaseServerClient();
  if (!sb) return null;
  const { data: opp } = await sb.from("opportunities").select("*, organizations(id, name, website)").eq("id", id).maybeSingle();
  if (!opp) return null;

  const [reqs, verifs, changes, reports] = await Promise.all([
    sb.from("eligibility_requirements").select("id, kind, value, quote, is_hard, position").eq("opportunity_id", id).order("position").order("created_at"),
    sb.from("opportunity_field_verifications").select("check_kind, verified_by, verified_at, source_url, note").eq("opportunity_id", id),
    sb.from("opportunity_changes").select("id, field, old_value, new_value, changed_by, changed_at, reason").eq("opportunity_id", id).order("changed_at", { ascending: false }).limit(50),
    sb.from("opportunity_reports").select("id, message, status, created_at").eq("opportunity_id", id).order("created_at", { ascending: false }).limit(20),
  ]);

  // Names for "verified by" / "changed by".
  const ids = new Set<string>();
  for (const v of verifs.data ?? []) if (v.verified_by) ids.add(v.verified_by);
  for (const c of changes.data ?? []) if (c.changed_by) ids.add(c.changed_by);
  const { data: people } = ids.size
    ? await sb.from("profiles").select("id, email, full_name").in("id", [...ids])
    : { data: [] as { id: string; email: string | null; full_name: string | null }[] };
  const names = Object.fromEntries((people ?? []).map((p) => [p.id, p.full_name ?? p.email ?? "Unknown"]));

  return {
    opportunity: opp as OpportunityDetail,
    requirements: (reqs.data ?? []) as Requirement[],
    verifications: (verifs.data ?? []) as VerificationRecord[],
    changes: (changes.data ?? []) as ChangeRecord[],
    reports: (reports.data ?? []) as { id: string; message: string; status: string; created_at: string }[],
    names: names as Record<string, string>,
  };
}

export type SourceRow = {
  id: string; name: string; url: string; kind: string; country_iso2: string | null;
  crawl_every_days: number; last_crawled_at: string | null; active: boolean; notes: string | null; created_at: string;
};

export async function listSources(): Promise<SourceRow[]> {
  const sb = await createSupabaseServerClient();
  if (!sb) return [];
  const { data } = await sb.from("sources").select("*").order("active", { ascending: false }).order("name").limit(500);
  return (data ?? []) as SourceRow[];
}

export type ReportRow = {
  id: string; message: string; status: string; created_at: string; resolved_at: string | null;
  opportunities: { id: string; title: string } | null;
};

export async function listReports(status: "open" | "closed"): Promise<ReportRow[]> {
  const sb = await createSupabaseServerClient();
  if (!sb) return [];
  let req = sb.from("opportunity_reports").select("id, message, status, created_at, resolved_at, opportunities(id, title)")
    .order("created_at", { ascending: false }).limit(200);
  req = status === "open" ? req.eq("status", "open") : req.neq("status", "open");
  const { data } = await req;
  return (data ?? []) as unknown as ReportRow[];
}

export async function countOpenReports(): Promise<number> {
  const sb = await createSupabaseServerClient();
  if (!sb) return 0;
  const { count } = await sb.from("opportunity_reports").select("id", { count: "exact", head: true }).eq("status", "open");
  return count ?? 0;
}
