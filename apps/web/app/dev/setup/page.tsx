import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, CircleAlert, CircleX } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { clientEnv, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/features/identity";

export const metadata: Metadata = { title: "Setup check", robots: { index: false } };

type Check = { label: string; status: "ok" | "warn" | "fail"; detail: string };

/** Development-only checklist for connecting Supabase (never shows secret values). */
export default function SetupPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="main" className="container-page max-w-3xl py-14">
      <Eyebrow>Development</Eyebrow>
      <h1 className="mt-3 text-h2 font-semibold">Setup check</h1>
      <p className="mt-2 text-muted-foreground">Values are never shown here, only whether they are set and working.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Checking…</p>}>
        <Checks />
      </Suspense>
    </main>
  );
}

async function Checks() {
  await connection();
  const checks: Check[] = [];
  const url = clientEnv.NEXT_PUBLIC_SUPABASE_URL;

  checks.push(
    url
      ? { label: "Supabase URL", status: "ok", detail: `Set (${new URL(url).hostname.replace(/^[^.]+/, "•••")})` }
      : { label: "Supabase URL", status: "fail", detail: "NEXT_PUBLIC_SUPABASE_URL is empty in apps/web/.env.local" },
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ? { label: "Publishable key", status: "ok", detail: "Set" }
      : { label: "Publishable key", status: "fail", detail: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is empty in apps/web/.env.local" },
    { label: "Site URL", status: "ok", detail: clientEnv.NEXT_PUBLIC_SITE_URL },
    clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY
      ? { label: "Bot check (Turnstile)", status: "ok", detail: "Site key set. Also enable CAPTCHA in Supabase Auth settings." }
      : { label: "Bot check (Turnstile)", status: "warn", detail: "Optional for now. Recommended before launch." },
  );

  if (isSupabaseConfigured()) {
    const supabase = (await createSupabaseServerClient())!;
    const { data, error } = await supabase.from("app_settings").select("key").limit(20);
    if (error) {
      const missing = /does not exist|schema cache|PGRST205|42P01/i.test(`${error.code} ${error.message}`);
      checks.push({
        label: "Database migration",
        status: "fail",
        detail: missing
          ? "Connected, but the tables are missing. Run supabase/migrations/20261225090000_identity_settings.sql in the SQL editor."
          : `Could not reach the database (${error.code ?? "error"}). Check the URL and key.`,
      });
    } else {
      checks.push({ label: "Database migration", status: "ok", detail: `Connected. ${data.length} public settings readable.` });
    }

    const user = await getCurrentUser();
    checks.push(
      user
        ? {
            label: "Your account",
            status: user.role === "admin" ? "ok" : "warn",
            detail: user.role === "admin" ? "Signed in as an admin." : `Signed in as ${user.role}. Make yourself admin with the SQL in supabase/README.md.`,
          }
        : { label: "Your account", status: "warn", detail: "Not signed in. Sign in at /signin, then make yourself admin." },
    );
  }

  const icon = { ok: CheckCircle2, warn: CircleAlert, fail: CircleX };
  const tone = { ok: "text-success", warn: "text-warning", fail: "text-critical" };

  return (
    <ul className="mt-8 divide-y divide-border rounded-3xl border border-border bg-card">
      {checks.map((c) => {
        const Icon = icon[c.status];
        return (
          <li key={c.label} className="flex gap-3 px-5 py-4">
            <Icon className={`mt-0.5 size-5 shrink-0 ${tone[c.status]}`} aria-label={c.status} />
            <div>
              <p className="font-medium">{c.label}</p>
              <p className="text-sm text-muted-foreground">{c.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
