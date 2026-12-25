"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/features/identity";
import { getPublicReference } from "@/features/opportunities";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProfileSchema, founderSectors, profileFacts, type ProfileInput } from "./profile";

export type SaveResult = { ok: true } | { ok: false; error: string; signIn?: boolean };

/**
 * Create or update the founder's startup from a full profile, then record their answers as
 * confirmed facts (source "founder"). Validates everything again on the server.
 */
export async function saveStartupProfile(input: ProfileInput): Promise<SaveResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to save your profile.", signIn: true };

  const parsed = ProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Some answers need another look." };
  const p = parsed.data;

  const ref = await getPublicReference();
  const countries = new Map(ref.countries.map((c) => [c.iso2, c.name]));
  const sectors = new Map(founderSectors(ref.sectors).map((s) => [s.slug, s.name]));
  if (!countries.has(p.country_iso2)) return { ok: false, error: "Pick the country you're based in from the list." };
  if (p.registration_country && !countries.has(p.registration_country)) return { ok: false, error: "Pick the country you're registered in from the list." };
  const unknown = p.sector_slugs.filter((s) => !sectors.has(s));
  if (unknown.length) return { ok: false, error: "One of the sectors isn't on our list any more. Pick again." };

  const sb = await createSupabaseServerClient();
  if (!sb) return { ok: false, error: "The database isn't connected." };

  const row = { ...p, onboarding_completed_at: new Date().toISOString() };
  const { data: existing } = await sb.from("startups").select("id, onboarding_completed_at").eq("owner_id", user.id).maybeSingle();
  const saved = existing
    ? await sb.from("startups").update({ ...row, onboarding_completed_at: existing.onboarding_completed_at ?? row.onboarding_completed_at }).eq("id", existing.id).select("id").single()
    : await sb.from("startups").insert(row).select("id").single();
  if (saved.error || !saved.data) return { ok: false, error: "We couldn't save your profile. Try again." };

  const facts = profileFacts(p, { country: (c) => countries.get(c) ?? c, sector: (s) => sectors.get(s) ?? s })
    .map((f) => ({ ...f, startup_id: saved.data.id, source: "founder", status: "confirmed" }));
  const keep = facts.map((f) => f.key);
  const [{ error: factError }] = await Promise.all([
    sb.from("startup_facts").upsert(facts, { onConflict: "startup_id,key" }),
    // Facts for answers the founder has since cleared.
    sb.from("startup_facts").delete().eq("startup_id", saved.data.id).eq("source", "founder").not("key", "in", `(${keep.join(",")})`),
  ]);
  if (factError) return { ok: false, error: "Your profile saved, but some details didn't. Try saving again." };

  refresh();
  return { ok: true };
}
