"use server";

import { refresh, updateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/features/identity";
import { isSettingKey, parseSettingInput } from "./registry";

export type UpdateSettingState = { ok?: boolean; error?: string; key?: string };

/** Admin-only: change one setting. RLS also enforces admin; the database trigger writes the audit log. */
export async function updateSetting(_prev: UpdateSettingState, formData: FormData): Promise<UpdateSettingState> {
  await requireAdmin("/admin/settings");

  const key = formData.get("key")?.toString() ?? "";
  if (!isSettingKey(key)) return { error: "Unknown setting." };

  const parsed = parseSettingInput(key, formData.get("value"));
  if (!parsed.success) return { key, error: parsed.error.issues[0]?.message ?? "Invalid value." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { key, error: "Database not configured." };

  const { data: auth } = await supabase.auth.getClaims();
  const { error, count } = await supabase
    .from("app_settings")
    .update({ value: parsed.data, updated_by: auth?.claims?.sub }, { count: "exact" })
    .eq("key", key);
  if (error) return { key, error: "Could not save. Check that you are an admin." };
  if (count === 0) return { key, error: "Setting row missing. Run the latest database migration." };

  updateTag("settings");
  refresh();
  return { ok: true, key };
}
