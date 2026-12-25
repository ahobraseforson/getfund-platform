"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { UserRole } from "@tvn/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { clientEnv } from "@/lib/env";
import { getSettings } from "@/features/settings";
import { isDisposableEmail } from "./disposable-email";
import { safeNext } from "./safe-next";
import { requireAdmin, requireUser } from "./session";

// ─────────────────────────────────────────────────────────────
// Sign-in: email one-time code (B-14). One action drives the whole form.
// ─────────────────────────────────────────────────────────────

export type SignInState =
  | { step: "email"; error?: string; email?: string }
  | { step: "code"; email: string; next: string; error?: string; notice?: string };

const emailSchema = z.email({ error: "Enter a valid email address." }).max(254);
const codeSchema = z.string().trim().regex(/^\d{6,10}$/, { error: "Enter the code from your email." });

const NOT_CONFIGURED = "Sign-in isn't available yet: the database connection is not configured.";

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("captcha")) return "Please complete the bot check and try again.";
  if (m.includes("rate") || m.includes("too many") || m.includes("security purposes"))
    return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("expired") || m.includes("invalid") || m.includes("token"))
    return "That code is wrong or has expired. Check the latest email, or send a new code.";
  if (m.includes("signups not allowed")) return "New sign-ups are closed right now.";
  return "Something went wrong. Please try again.";
}

async function sendCode(formData: FormData, emailInput: string | undefined): Promise<SignInState> {
  const next = safeNext(formData.get("next")?.toString());
  const parsed = emailSchema.safeParse(emailInput?.trim().toLowerCase());
  if (!parsed.success) return { step: "email", email: emailInput, error: parsed.error.issues[0]?.message };
  const email = parsed.data;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { step: "email", email, error: NOT_CONFIGURED };

  const settings = await getSettings();
  if (settings["signup.block_disposable_email"] && isDisposableEmail(email)) {
    return { step: "email", email, error: "Please use a permanent email address, not a disposable one." };
  }

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${clientEnv.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=${encodeURIComponent(next)}`,
      captchaToken: formData.get("cf-turnstile-response")?.toString() || undefined,
      data: { marketing_opt_in: formData.get("marketing") === "on" },
    },
  });
  if (error) return { step: "email", email, error: friendlyAuthError(error.message) };

  return { step: "code", email, next, notice: `We sent a sign-in code to ${email}. It expires in one hour.` };
}

async function verifyCode(prev: SignInState, formData: FormData): Promise<SignInState> {
  if (prev.step !== "code") return { step: "email", error: "Start again: enter your email." };
  const { email, next } = prev;
  const parsed = codeSchema.safeParse(formData.get("code")?.toString());
  if (!parsed.success) return { ...prev, notice: undefined, error: parsed.error.issues[0]?.message };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ...prev, notice: undefined, error: NOT_CONFIGURED };

  const { error } = await supabase.auth.verifyOtp({ email, token: parsed.data, type: "email" });
  if (error) return { ...prev, notice: undefined, error: friendlyAuthError(error.message) };

  redirect(next);
}

/** Form action for the sign-in card. `intent`: send | verify | resend | restart. */
export async function signInAction(prev: SignInState, formData: FormData): Promise<SignInState> {
  switch (formData.get("intent")) {
    case "verify":
      return verifyCode(prev, formData);
    case "resend":
      return prev.step === "code" ? sendCode(formData, prev.email) : prev;
    case "restart":
      return { step: "email", email: prev.email };
    default:
      return sendCode(formData, formData.get("email")?.toString());
  }
}

/** Google sign-in (PKCE). /auth/callback exchanges the code for a session. */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNext(formData.get("next")?.toString());
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/signin?error=not_configured`);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${clientEnv.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(`/signin?error=google&next=${encodeURIComponent(next)}`);
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/");
}

// ─────────────────────────────────────────────────────────────
// Profile (own row; column grants limit what can change)
// ─────────────────────────────────────────────────────────────

export type FormState = { ok?: boolean; error?: string };

const profileSchema = z.object({
  full_name: z.string().trim().max(120, { error: "Keep your name under 120 characters." }),
  country_iso2: z.union([z.literal(""), z.string().regex(/^[A-Z]{2}$/)]),
  marketing_opt_in: z.boolean(),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/app/account");
  const parsed = profileSchema.safeParse({
    full_name: formData.get("full_name")?.toString() ?? "",
    country_iso2: formData.get("country_iso2")?.toString() ?? "",
    marketing_opt_in: formData.get("marketing_opt_in") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NOT_CONFIGURED };
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name || null,
      country_iso2: parsed.data.country_iso2 || null,
      marketing_opt_in: parsed.data.marketing_opt_in,
    })
    .eq("id", user.id);
  if (error) return { error: "Could not save your profile. Please try again." };

  refresh();
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// Roles (admin only; the database function re-checks and audits)
// ─────────────────────────────────────────────────────────────

export async function changeUserRole(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/users");
  const target = z.uuid().safeParse(formData.get("user_id"));
  const role = UserRole.schema.safeParse(formData.get("role"));
  if (!target.success || !role.success) return { error: "Invalid request." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NOT_CONFIGURED };
  const { error } = await supabase.rpc("set_user_role", { target: target.data, new_role: role.data });
  if (error) {
    return { error: error.message.includes("own admin role") ? "You can't remove your own admin role." : "Could not change the role." };
  }

  refresh();
  return { ok: true };
}
