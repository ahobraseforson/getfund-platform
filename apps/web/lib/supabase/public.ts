import "server-only";
import { createClient } from "@supabase/supabase-js";
import { clientEnv, isSupabaseConfigured } from "@/lib/env";

/**
 * Cookie-less Supabase client acting as an anonymous visitor. Safe inside "use cache":
 * it never reads the request, and RLS limits it to what the public may see.
 * Returns null until Supabase is configured.
 */
export function createSupabasePublicClient() {
  if (!isSupabaseConfigured()) return null;
  return createClient(clientEnv.NEXT_PUBLIC_SUPABASE_URL!, clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
