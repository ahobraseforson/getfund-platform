import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, safeNext, signInAction, signInWithGoogle } from "@/features/identity";
import { getSettings } from "@/features/settings";
import { clientEnv, isSupabaseConfigured } from "@/lib/env";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  google: "Google sign-in didn't work. Try again, or use your email instead.",
  link: "That sign-in link is invalid or has expired. Enter your email to get a new code.",
  not_configured: "Sign-in isn't available yet: the database connection is not configured.",
};

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <div className="dark relative flex min-h-dvh flex-col bg-background text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_40rem_at_80%_-10%,color-mix(in_oklab,var(--brand-green)_22%,transparent),transparent_60%)]" />
      <header className="relative container-page py-6">
        <Logo />
      </header>
      <main id="main" className="relative flex flex-1 items-start justify-center px-4 pt-6 pb-16 sm:items-center sm:pt-0">
        <div className="light w-full max-w-md rounded-panel bg-card p-6 text-foreground shadow-float sm:p-9">
          <Suspense fallback={<FormSkeleton />}>
            <SignInContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <footer className="relative container-page pb-6 text-xs text-muted-foreground">
        By continuing you agree to our Terms and Privacy Policy.
      </footer>
    </div>
  );
}

async function SignInContent({ searchParams }: Pick<PageProps<"/signin">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined);

  if (await getCurrentUser()) redirect(next);

  const errorKey = typeof params.error === "string" ? params.error : undefined;
  const settings = await getSettings();
  const turnstileSiteKey = settings["signup.turnstile_enabled"] ? clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined;

  return (
    <SignInForm
      next={next}
      action={signInAction}
      googleAction={signInWithGoogle}
      turnstileSiteKey={turnstileSiteKey}
      initialError={!isSupabaseConfigured() ? ERRORS.not_configured : errorKey ? ERRORS[errorKey] : undefined}
    />
  );
}

function FormSkeleton() {
  return (
    <div className="space-y-4" aria-busy>
      <Skeleton className="h-7 w-3/4" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-13 w-full rounded-full" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-13 w-full rounded-full" />
    </div>
  );
}
