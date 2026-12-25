"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { draftToInput, saveStartupProfile, type ProfileDraft } from "@/features/startups/client";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DRAFT_KEY } from "./onboarding-flow";

/** Saves the onboarding draft from this browser once the founder has signed in. */
export function FinishOnboarding() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let draft: ProfileDraft | null = null;
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as ProfileDraft | null;
    } catch {}
    if (!draft) {
      router.replace("/start");
      return;
    }
    saveStartupProfile(draftToInput(draft)).then((res) => {
      if (!res.ok) return setError(res.error);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      router.replace("/app?welcome=1");
    }, () => setError("We couldn't save your profile. Try again."));
  }, [router]);

  return (
    <div className="light mx-auto max-w-xl rounded-[1.75rem] bg-card p-8 text-center text-foreground shadow-float sm:p-10">
      {error ? (
        <>
          <h1 className="text-h3 font-semibold">Your profile isn&apos;t saved yet</h1>
          <p role="alert" className="mt-3 text-muted-foreground">{error}</p>
          <Link href="/start" className={cn(buttonVariants({ size: "lg" }), "mt-6")}>Check my answers</Link>
        </>
      ) : (
        <>
          <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden />
          <h1 className="mt-4 text-h3 font-semibold" role="status">Saving your profile…</h1>
        </>
      )}
    </div>
  );
}
