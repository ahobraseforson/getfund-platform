import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FinishOnboarding } from "@/components/onboarding/finish-onboarding";
import { requireUser } from "@/features/identity";

export const metadata: Metadata = { title: "Saving your profile", robots: { index: false } };

/** After sign-in: saves the answers kept in this browser to the founder's account. */
export default function FinishPage() {
  return (
    <div className="flex min-h-[70dvh] items-center pt-32 pb-16 sm:pt-36">
      <div className="container-page">
        <Suspense fallback={<Skeleton className="mx-auto h-56 max-w-xl rounded-[1.75rem] bg-white/10" />}>
          <Gate />
        </Suspense>
      </div>
    </div>
  );
}

async function Gate() {
  await requireUser("/start/finish");
  return <FinishOnboarding />;
}
