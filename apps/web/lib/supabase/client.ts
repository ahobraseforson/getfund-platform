"use client";
import { createBrowserClient } from "@supabase/ssr";
import { clientEnv, isSupabaseConfigured } from "@/lib/env";

/** Supabase client for Client Components. Returns null until configured. */
export function createSupabaseBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  return createBrowserClient(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL!,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
