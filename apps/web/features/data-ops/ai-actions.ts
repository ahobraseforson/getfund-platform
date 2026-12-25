"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { OPPORTUNITIES_TAG } from "@/features/opportunities";
import { z } from "zod";
import { requireStaff } from "@/features/identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionState } from "./actions";
import { getAiStatus } from "./ai-queries";
import { AiError, extractOpportunity, type ExtractionResult } from "./claude";
import { checkQuotes } from "./extraction";
import { fetchPage, PageFetchError, type FetchedPage } from "./fetch-page";

type Sb = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

/**
 * Saves a snapshot of a page and, if a known page's text changed since we last read it,
 * flags the listings that rely on it ("source changed" → needs re-checking).
 */
async function recordSnapshot(sb: Sb, page: FetchedPage, sourceId: string | null) {
  const { data: source } = sourceId
    ? await sb.from("sources").select("id, url, last_content_hash").eq("id", sourceId).maybeSingle()
    : await sb.from("sources").select("id, url, last_content_hash").in("url", [page.url, page.finalUrl]).limit(1).maybeSingle();

  const { data: snap } = await sb.from("source_snapshots")
    .insert({ source_id: source?.id ?? null, url: page.finalUrl, http_status: page.status, content_hash: page.contentHash })
    .select("id").single();

  let previous: string | null = source?.last_content_hash ?? null;
  if (source) {
    await sb.from("sources").update({ last_crawled_at: new Date().toISOString(), last_content_hash: page.contentHash }).eq("id", source.id);
  }
  if (!previous) {
    const { data: linked } = await sb.from("opportunity_sources").select("content_hash")
      .in("url", [page.url, page.finalUrl]).not("content_hash", "is", null).limit(1).maybeSingle();
    previous = linked?.content_hash ?? null;
  }

  let flagged = 0;
  for (const url of new Set([page.url, page.finalUrl, source?.url].filter((u): u is string => Boolean(u)))) {
    if (previous && previous !== page.contentHash) {
      const { data } = await sb.rpc("mark_source_changed", { p_url: url, p_hash: page.contentHash });
      flagged += Number(data ?? 0);
    } else {
      // First read or unchanged: just remember the hash on linked listing sources.
      await sb.from("opportunity_sources").update({ content_hash: page.contentHash, last_checked_at: new Date().toISOString() }).eq("url", url);
    }
  }
  return { snapshotId: snap?.id ?? null, sourceId: source?.id ?? null, changed: Boolean(previous && previous !== page.contentHash), flagged };
}

async function recordUsage(sb: Sb, spent: Omit<ExtractionResult, "extraction" | "requestId">, status: "ok" | "error", ref: string | null) {
  await sb.rpc("record_ai_request", {
    p_feature: "extraction",
    p_model: spent.model,
    p_input_tokens: spent.usage.input_tokens,
    p_output_tokens: spent.usage.output_tokens,
    p_cache_read_tokens: spent.usage.cache_read_input_tokens,
    p_cache_write_tokens: spent.usage.cache_creation_input_tokens,
    p_cost_usd: spent.costUsd,
    p_latency_ms: spent.latencyMs,
    p_status: status,
    p_request_ref: ref,
  });
}

/** Read a funder page with AI and put the result in the inbox for a person to review. */
export async function readPageWithAi(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/candidates");
  const url = formData.get("url")?.toString().trim() ?? "";
  if (!url) return { fieldErrors: { url: "Paste the link to the funder's page" } };
  const sourceId = z.uuid().safeParse(formData.get("source_id")).data ?? null;

  const status = await getAiStatus();
  if (status.blockedReason) return { error: status.blockedReason };

  const sb = await createSupabaseServerClient();
  if (!sb) return { error: "Database not configured." };

  let page: FetchedPage;
  try {
    page = await fetchPage(url);
  } catch (e) {
    return { error: e instanceof PageFetchError ? e.message : "Could not read that page." };
  }
  const snap = await recordSnapshot(sb, page, sourceId);

  const { data: sectors } = await sb.from("sectors").select("slug, name").order("slug");
  let result: ExtractionResult;
  try {
    result = await extractOpportunity({
      url: page.finalUrl, title: page.title, text: page.text, truncated: page.truncated,
      sectors: sectors ?? [], today: new Date().toISOString().slice(0, 10),
    });
  } catch (e) {
    const spent = (e as { spent?: Omit<ExtractionResult, "extraction" | "requestId"> }).spent;
    if (spent) await recordUsage(sb, spent, "error", null);
    if (e instanceof AiError) return { error: e.message };
    console.error("AI extraction failed", e);
    return { error: "The AI step failed. Try again." };
  }
  await recordUsage(sb, result, "ok", result.requestId);

  const e = result.extraction;
  const { data: candidate, error } = await sb.from("extraction_candidates").insert({
    origin: snap.sourceId ? "source_crawl" : "manual",
    source_id: snap.sourceId,
    snapshot_id: snap.snapshotId,
    discovered_url: page.finalUrl,
    page_title: page.title,
    input_truncated: page.truncated,
    extracted: e,
    missing_fields: e.missing_fields.slice(0, 40).map((f) => f.slice(0, 60)),
    possibly_expired: e.possibly_expired,
    quotes_checked: checkQuotes(e, page.text),
    model: result.model,
  }).select("id").single();
  if (error) return { error: "The AI result could not be saved. Try again." };

  redirect(`/admin/candidates/${candidate.id}${snap.flagged ? `?flagged=${snap.flagged}` : ""}`);
}

/** Re-read a source page without AI and flag listings if its text changed. Free: no AI cost. */
export async function checkSourceForChanges(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/sources");
  const id = z.uuid().safeParse(formData.get("source_id"));
  if (!id.success) return { error: "Invalid request." };
  const sb = await createSupabaseServerClient();
  if (!sb) return { error: "Database not configured." };
  const { data: source } = await sb.from("sources").select("id, url").eq("id", id.data).maybeSingle();
  if (!source) return { error: "Source not found." };

  let page: FetchedPage;
  try {
    page = await fetchPage(source.url);
  } catch (e) {
    return { error: e instanceof PageFetchError ? e.message : "Could not read that page." };
  }
  const snap = await recordSnapshot(sb, page, source.id);
  if (snap.flagged) updateTag(OPPORTUNITIES_TAG);
  refresh();
  return {
    ok: true,
    message: snap.changed
      ? `The page changed since last time.${snap.flagged ? ` ${snap.flagged} listing(s) flagged for re-checking.` : ""}`
      : "No change since last time (or this is the first check).",
  };
}

/** reject | duplicate | reopen */
export async function setCandidateStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireStaff("/admin/candidates");
  const id = z.uuid().safeParse(formData.get("candidate_id"));
  if (!id.success) return { error: "Invalid request." };
  const op = formData.get("op");
  const duplicateOf = z.uuid().safeParse(formData.get("opportunity_id")).data ?? null;
  const patch =
    op === "reject" ? { status: "rejected", reviewed_by: user.id, reviewed_at: new Date().toISOString() }
    : op === "duplicate" ? { status: "duplicate", opportunity_id: duplicateOf, reviewed_by: user.id, reviewed_at: new Date().toISOString() }
    : op === "reopen" ? { status: "new", reviewed_by: null, reviewed_at: null }
    : null;
  if (!patch) return { error: "Invalid request." };

  const sb = await createSupabaseServerClient();
  if (!sb) return { error: "Database not configured." };
  const { error } = await sb.from("extraction_candidates").update(patch).eq("id", id.data);
  if (error) return { error: "Could not update. Try again." };
  refresh();
  return { ok: true };
}
