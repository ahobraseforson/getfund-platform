import type { Metadata } from "next";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { Skeleton } from "@/components/ui/skeleton";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { getCurrentUser } from "@/features/identity";
import { getPublicReference } from "@/features/opportunities";
import { founderSectors, getMyStartup } from "@/features/startups";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Get matched",
  description: "Answer a few quick questions about your startup to see the funding that fits.",
  robots: { index: false },
};

/** Onboarding (F1/F2): website or idea first, then only the questions still missing. */
export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <div className="pt-32 pb-20 sm:pt-36">
      <div className="container-page">
        <div className="mb-8 max-w-2xl">
          <Eyebrow>Get matched</Eyebrow>
          <p className="mt-3 text-lead text-white/75">A few quick questions, about two minutes. Your answers stay in this browser until you save.</p>
        </div>
        <Suspense fallback={<FlowSkeleton />}>
          <Flow searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Flow({ searchParams }: Pick<PageProps<"/start">, "searchParams">) {
  const [sp, user, ref] = await Promise.all([searchParams, getCurrentUser(), getPublicReference()]);
  // Already onboarded: edit from the dashboard instead of starting again.
  if (user) {
    const startup = await getMyStartup();
    if (startup?.onboarding_completed_at) redirect("/app/profile");
  }
  const url = typeof sp.url === "string" ? sp.url.trim().slice(0, 300) : null;
  return (
    <OnboardingFlow
      countries={ref.founderCountries}
      sectors={founderSectors(ref.sectors)}
      signedIn={Boolean(user)}
      initialUrl={url}
    />
  );
}

function FlowSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Skeleton className="h-[34rem] rounded-[1.75rem] bg-white/10" />
      <Skeleton className="hidden h-[26rem] rounded-[1.75rem] bg-white/10 lg:block" />
    </div>
  );
}
