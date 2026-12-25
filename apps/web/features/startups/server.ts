import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileDraft } from "./profile";

export type Startup = ProfileDraft & {
  id: string;
  profile_version: number;
  onboarding_completed_at: string | null;
  updated_at: string;
};

const COLUMNS =
  "id, name, website, one_liner, idea_text, stage, country_iso2, city, founded_year, is_incorporated, registration_country, founder_count, team_size, founder_traits, sector_slugs, needs, revenue_band, profile_version, onboarding_completed_at, updated_at";

/** The signed-in founder's startup, or null (signed out, or not started yet). Deduplicated per request. */
export const getMyStartup = cache(async (): Promise<Startup | null> => {
  const sb = await createSupabaseServerClient();
  if (!sb) return null;
  const { data: claims } = await sb.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return null;
  const { data } = await sb.from("startups").select(COLUMNS).eq("owner_id", uid).maybeSingle();
  return (data as Startup | null) ?? null;
});
