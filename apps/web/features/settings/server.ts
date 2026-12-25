import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveSettings, type Settings } from "./registry";

/**
 * Current settings for this request. Row-level security decides what is visible:
 * everyone sees public settings, staff see all. Anything not visible uses its default.
 */
export const getSettings = cache(async (): Promise<Settings> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return resolveSettings([]).settings;
  const { data, error } = await supabase.from("app_settings").select("key, value");
  if (error) return resolveSettings([]).settings;
  return resolveSettings(data ?? []).settings;
});

export const SETTINGS_TAG = "settings";

/**
 * Public settings only (what an anonymous visitor may see), cached for a few minutes.
 * Use this on public pages: it needs no cookies, so those pages can be prerendered.
 * updateSetting refreshes it immediately.
 */
export async function getPublicSettings(): Promise<Settings> {
  "use cache";
  cacheLife("minutes");
  cacheTag(SETTINGS_TAG);
  const supabase = createSupabasePublicClient();
  if (!supabase) return resolveSettings([]).settings;
  const { data, error } = await supabase.from("app_settings").select("key, value");
  if (error) return resolveSettings([]).settings;
  return resolveSettings(data ?? []).settings;
}

export type SettingRow = {
  key: string;
  value: unknown;
  description: string | null;
  is_public: boolean;
  updated_at: string;
  updated_by: string | null;
};

/** All rows with metadata, for the admin settings page (staff only via RLS). */
export async function listSettingRows(): Promise<SettingRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("app_settings")
    .select("key, value, description, is_public, updated_at, updated_by")
    .order("key");
  return (data ?? []) as SettingRow[];
}
