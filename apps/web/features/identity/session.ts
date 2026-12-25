import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { UserRole } from "@tvn/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: UserRole;
};

/**
 * The signed-in user, verified via the JWT (getClaims), with their profile.
 * Deduplicated per request. Returns null when signed out or Supabase is not configured.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  return {
    id: userId,
    email: (profile?.email as string | null) ?? (data.claims.email as string | undefined) ?? null,
    fullName: (profile?.full_name as string | null) ?? null,
    role: ((profile?.role as UserRole | undefined) ?? "founder"),
  };
});

/** Redirects to sign-in (returning here afterwards) when nobody is signed in. */
export async function requireUser(returnTo = "/app"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Editors and admins. Others get a 404 so the admin area isn't advertised. */
export async function requireStaff(returnTo = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "editor" && user.role !== "admin") notFound();
  return user;
}

export async function requireAdmin(returnTo = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "admin") notFound();
  return user;
}
