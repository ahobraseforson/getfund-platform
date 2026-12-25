"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { OPPORTUNITIES_TAG } from "@/features/opportunities";
import { z } from "zod";
import { ConstraintKind, SourceKind, VerificationCheck } from "@tvn/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireStaff } from "@/features/identity";
import { parseOpportunityForm } from "./opportunity-form";
import { parseCandidateRequirements } from "./extraction";

export type ActionState = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> };

const NOT_CONFIGURED: ActionState = { error: "Database not configured." };

/** Turn a Postgres/PostgREST error into something an editor can act on. */
function dbError(e: { code?: string; message: string; hint?: string | null }): string {
  if (e.code === "P0001" || e.code === "23514" || e.code === "23503") return e.hint ? `${e.message}. ${e.hint}.` : e.message;
  if (e.code === "23505") return "Something with the same unique value already exists (for example the same URL).";
  if (e.code === "42501") return "You don't have permission to do that.";
  return "Could not save. Please try again.";
}

/** Refresh this screen and the public catalogue (cached for a few minutes otherwise). */
function changed() {
  updateTag(OPPORTUNITIES_TAG);
  refresh();
}

async function client() {
  const sb = await createSupabaseServerClient();
  return sb;
}

// ─────────────────────────────────────────────────────────────
// Opportunities
// ─────────────────────────────────────────────────────────────

export async function saveOpportunity(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireStaff("/admin/opportunities");
  const id = z.uuid().safeParse(formData.get("id")).data ?? null;
  const candidateId = z.uuid().safeParse(formData.get("candidate_id")).data ?? null;
  const parsed = parseOpportunityForm(formData);
  if (!parsed.ok) return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors };

  const sb = await client();
  if (!sb) return NOT_CONFIGURED;

  const row = { ...parsed.row };
  if (parsed.organizationName) {
    const { data: existing } = await sb.from("organizations").select("id").ilike("name", parsed.organizationName).limit(1).maybeSingle();
    if (existing) row.organization_id = existing.id;
    else {
      const { data: org, error } = await sb.from("organizations").insert({ name: parsed.organizationName }).select("id").single();
      if (error) return { error: dbError(error) };
      row.organization_id = org.id;
    }
  }

  if (id) {
    const { error } = await sb.from("opportunities").update(row).eq("id", id);
    if (error) return { error: dbError(error) };
    updateTag(OPPORTUNITIES_TAG);
    redirect(`/admin/opportunities/${id}?saved=1`);
  }

  const { data, error } = await sb.from("opportunities").insert(row).select("id").single();
  if (error) return { error: dbError(error) };
  if (candidateId) await promoteCandidate(sb, candidateId, data.id, user.id);
  updateTag(OPPORTUNITIES_TAG);
  redirect(`/admin/opportunities/${data.id}?created=1`);
}

/** Link an AI candidate to the new draft and copy its eligibility requirements (with their quotes). */
async function promoteCandidate(sb: NonNullable<Awaited<ReturnType<typeof client>>>, candidateId: string, opportunityId: string, userId: string) {
  const { data: cand } = await sb.from("extraction_candidates").select("extracted, status").eq("id", candidateId).maybeSingle();
  if (!cand || cand.status !== "new") return;
  const reqs = parseCandidateRequirements(cand.extracted);
  if (reqs.length) {
    await sb.from("eligibility_requirements").insert(reqs.map((r, i) => ({ ...r, opportunity_id: opportunityId, position: i })));
  }
  await sb.from("extraction_candidates").update({
    status: "promoted", opportunity_id: opportunityId, reviewed_by: userId, reviewed_at: new Date().toISOString(),
  }).eq("id", candidateId);
}

const idSchema = z.uuid();

export async function verifyCheck(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/opportunities");
  const id = idSchema.safeParse(formData.get("opportunity_id"));
  const check = VerificationCheck.schema.safeParse(formData.get("check"));
  if (!id.success || !check.success) return { error: "Invalid request." };
  const note = formData.get("note")?.toString().trim().slice(0, 1000) || null;
  const sourceUrl = formData.get("source_url")?.toString().trim() || null;
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) return { error: "The evidence link must start with https://" };

  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { error } = await sb.rpc("verify_opportunity_check", {
    p_opportunity: id.data, p_check: check.data, p_source_url: sourceUrl, p_note: note,
  });
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}

export async function unverifyCheck(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/opportunities");
  const id = idSchema.safeParse(formData.get("opportunity_id"));
  const check = VerificationCheck.schema.safeParse(formData.get("check"));
  if (!id.success || !check.success) return { error: "Invalid request." };
  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { error } = await sb.rpc("unverify_opportunity_check", {
    p_opportunity: id.data, p_check: check.data, p_reason: formData.get("reason")?.toString().slice(0, 500) || null,
  });
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}

/** publish | unpublish | archive | restore | clear_flags */
export async function setListingState(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/opportunities");
  const id = idSchema.safeParse(formData.get("opportunity_id"));
  if (!id.success) return { error: "Invalid request." };
  const op = formData.get("op");
  const patch: Record<string, unknown> | null =
    op === "publish" ? { visibility: "public" }
    : op === "unpublish" ? { visibility: "hidden" }
    : op === "archive" ? { archived_at: new Date().toISOString(), visibility: "hidden" }
    : op === "restore" ? { archived_at: null }
    : op === "clear_flags" ? { flags: [] }
    : null;
  if (!patch) return { error: "Invalid request." };

  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { error } = await sb.from("opportunities").update(patch).eq("id", id.data);
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// Eligibility requirements
// ─────────────────────────────────────────────────────────────

export async function addRequirement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/opportunities");
  const parsed = z.object({
    opportunity_id: z.uuid(),
    kind: ConstraintKind.schema,
    value: z.string().trim().min(1, { error: "Describe the requirement" }).max(500),
    quote: z.string().trim().max(2000),
    is_hard: z.boolean(),
  }).safeParse({
    opportunity_id: formData.get("opportunity_id"),
    kind: formData.get("kind"),
    value: formData.get("value") ?? "",
    quote: formData.get("quote") ?? "",
    is_hard: formData.get("is_hard") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid requirement." };

  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { opportunity_id, kind, value, quote, is_hard } = parsed.data;
  const { error } = await sb.from("eligibility_requirements").insert({
    opportunity_id, kind, value, quote: quote || null, is_hard,
  });
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}

export async function removeRequirement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/opportunities");
  const id = idSchema.safeParse(formData.get("requirement_id"));
  if (!id.success) return { error: "Invalid request." };
  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { error } = await sb.from("eligibility_requirements").delete().eq("id", id.data);
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// Sources
// ─────────────────────────────────────────────────────────────

export async function saveSource(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/sources");
  const parsed = z.object({
    name: z.string().trim().min(1, { error: "Name is required" }).max(200),
    url: z.string().trim().regex(/^https?:\/\/[^\s]+\.[^\s]+/i, { error: "Enter a full link starting with https://" }),
    kind: SourceKind.schema,
    country_iso2: z.union([z.literal(""), z.string().regex(/^[A-Z]{2}$/)]).transform((s) => s || null),
    crawl_every_days: z.coerce.number().int().min(1).max(365),
    notes: z.string().trim().max(1000).transform((s) => s || null),
  }).safeParse({
    name: formData.get("name") ?? "",
    url: formData.get("url") ?? "",
    kind: formData.get("kind") || "other",
    country_iso2: formData.get("country_iso2") ?? "",
    crawl_every_days: formData.get("crawl_every_days") || 7,
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid source." };

  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { error } = await sb.from("sources").insert(parsed.data);
  if (error) return { error: error.code === "23505" ? "That source URL is already in the registry." : dbError(error) };
  changed();
  return { ok: true };
}

export async function toggleSource(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("/admin/sources");
  const id = idSchema.safeParse(formData.get("source_id"));
  if (!id.success) return { error: "Invalid request." };
  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const { error } = await sb.from("sources").update({ active: formData.get("active") === "true" }).eq("id", id.data);
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// Reports
// ─────────────────────────────────────────────────────────────

export async function resolveReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireStaff("/admin/reports");
  const id = idSchema.safeParse(formData.get("report_id"));
  const status = z.enum(["resolved", "rejected", "open"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return { error: "Invalid request." };
  const sb = await client();
  if (!sb) return NOT_CONFIGURED;
  const closing = status.data !== "open";
  const { error } = await sb.from("opportunity_reports").update({
    status: status.data,
    resolved_by: closing ? user.id : null,
    resolved_at: closing ? new Date().toISOString() : null,
  }).eq("id", id.data);
  if (error) return { error: dbError(error) };
  changed();
  return { ok: true };
}
