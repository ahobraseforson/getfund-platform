import "server-only";
import { getSettings } from "@/features/settings";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAiConfigured } from "./claude";
import { ExtractionSchema, type Extraction } from "./extraction";

/** Staff-only reads for the AI inbox. RLS is the real guard; pages also call requireStaff(). */

export type AiStatus = {
  configured: boolean;
  spentToday: number;
  spentTodayMine: number;
  dailyCap: number;
  perUserCap: number;
  /** Why a new AI read would be refused right now, or null if it's allowed. */
  blockedReason: string | null;
};

export async function getAiStatus(): Promise<AiStatus> {
  const configured = isAiConfigured();
  const settings = await getSettings();
  const dailyCap = settings["ai.daily_spend_cap_usd"];
  const perUserCap = settings["ai.per_user_daily_cap_usd"];
  let spentToday = 0;
  let spentTodayMine = 0;
  const sb = await createSupabaseServerClient();
  if (sb) {
    const { data } = await sb.rpc("ai_spend_today");
    const row = Array.isArray(data) ? data[0] : data;
    spentToday = Number(row?.total ?? 0);
    spentTodayMine = Number(row?.mine ?? 0);
  }
  const blockedReason = !configured
    ? "AI isn't switched on yet. Add ANTHROPIC_API_KEY to the server settings."
    : spentToday >= dailyCap
      ? `Today's AI budget for everyone ($${dailyCap}) is used up. It resets at midnight UTC, or an admin can raise it in Settings.`
      : spentTodayMine >= perUserCap
        ? `Your AI budget for today ($${perUserCap}) is used up. It resets at midnight UTC, or an admin can raise it in Settings.`
        : null;
  return { configured, spentToday, spentTodayMine, dailyCap, perUserCap, blockedReason };
}

export type CandidateListItem = {
  id: string;
  status: string;
  origin: string;
  discovered_url: string | null;
  page_title: string | null;
  possibly_expired: boolean;
  missing_fields: string[];
  created_at: string;
  title: string | null;
  opportunity_id: string | null;
};

export async function listCandidates(status: "new" | "done"): Promise<CandidateListItem[]> {
  const sb = await createSupabaseServerClient();
  if (!sb) return [];
  let req = sb.from("extraction_candidates")
    .select("id, status, origin, discovered_url, page_title, possibly_expired, missing_fields, created_at, opportunity_id, extracted")
    .order("created_at", { ascending: false })
    .limit(200);
  req = status === "new" ? req.eq("status", "new") : req.neq("status", "new");
  const { data } = await req;
  return (data ?? []).map(({ extracted, ...c }) => ({
    ...(c as Omit<CandidateListItem, "title">),
    title: (extracted as { title?: { value?: string } } | null)?.title?.value || null,
  }));
}

export async function countNewCandidates(): Promise<number> {
  const sb = await createSupabaseServerClient();
  if (!sb) return 0;
  const { count } = await sb.from("extraction_candidates").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

export type CandidateDetail = {
  id: string;
  status: string;
  origin: string;
  discovered_url: string | null;
  page_title: string | null;
  input_truncated: boolean;
  possibly_expired: boolean;
  missing_fields: string[];
  model: string | null;
  created_at: string;
  reviewed_at: string | null;
  opportunity_id: string | null;
  source: { id: string; name: string } | null;
  /** null when the stored JSON no longer matches the schema (e.g. after a schema change). */
  extraction: Extraction | null;
  quotesChecked: Record<string, boolean>;
  duplicates: { id: string; title: string; official_url: string | null; reason: string }[];
};

export async function getCandidate(id: string): Promise<CandidateDetail | null> {
  const sb = await createSupabaseServerClient();
  if (!sb) return null;
  const { data } = await sb.from("extraction_candidates")
    .select("id, status, origin, discovered_url, page_title, input_truncated, possibly_expired, missing_fields, model, created_at, reviewed_at, opportunity_id, extracted, quotes_checked, sources(id, name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { extracted, quotes_checked, sources, ...rest } = data as typeof data & { sources: { id: string; name: string } | null };
  const parsed = ExtractionSchema.safeParse(extracted);
  const extraction = parsed.success ? parsed.data : null;
  const duplicates = extraction
    ? await findPossibleDuplicates({
        title: extraction.title.value,
        urls: [rest.discovered_url, extraction.official_url.value, extraction.apply_url.value],
      })
    : [];
  return {
    ...(rest as Omit<CandidateDetail, "source" | "extraction" | "quotesChecked" | "duplicates">),
    source: sources,
    extraction,
    quotesChecked: (quotes_checked ?? {}) as Record<string, boolean>,
    duplicates,
  };
}

/** Listings that may be the same opportunity: same official or apply link, or a very similar title. */
export async function findPossibleDuplicates(input: { title: string; urls: (string | null | undefined)[] }) {
  const sb = await createSupabaseServerClient();
  if (!sb) return [];
  const urls = [...new Set(input.urls.map((u) => u?.trim().replace(/[#?].*$/, "").replace(/\/$/, "")).filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u))))];
  const found = new Map<string, { id: string; title: string; official_url: string | null; reason: string }>();

  for (const u of urls) {
    const pattern = `${u.replace(/[%_,()]/g, "")}%`;
    const { data } = await sb.from("opportunities").select("id, title, official_url")
      .or(`official_url.ilike.${pattern},apply_url.ilike.${pattern}`).limit(5);
    for (const o of data ?? []) found.set(o.id, { ...o, reason: "Same link" });
  }

  // Title: every meaningful word must appear (cheap and good enough at our size).
  const words = input.title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
    .filter((w) => w.length > 3 && !["programme", "program", "fund", "grant", "call", "applications", "application"].includes(w))
    .slice(0, 4);
  if (words.length >= 2) {
    let q = sb.from("opportunities").select("id, title, official_url");
    for (const w of words) q = q.ilike("title", `%${w}%`);
    const { data } = await q.limit(5);
    for (const o of data ?? []) if (!found.has(o.id)) found.set(o.id, { ...o, reason: "Similar title" });
  }
  return [...found.values()];
}
