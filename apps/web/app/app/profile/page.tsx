import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Eyebrow } from "@/components/brand/eyebrow";
import { Skeleton } from "@/components/ui/skeleton";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { requireUser } from "@/features/identity";
import { getPublicReference } from "@/features/opportunities";
import { founderSectors, getMyStartup, type ProfileDraft } from "@/features/startups";

export const metadata: Metadata = { title: "Startup profile" };

export default function ProfilePage() {
  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Startup profile</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Your startup</h1>
        <p className="mt-2 text-lead text-muted-foreground">We use this to match you with funding. Change anything and save.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-[34rem] w-full rounded-[1.75rem]" />}>
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requireUser("/app/profile");
  const [startup, ref] = await Promise.all([getMyStartup(), getPublicReference()]);
  if (!startup) redirect("/start");
  const draft: ProfileDraft = {
    website: startup.website, idea_text: startup.idea_text, name: startup.name, one_liner: startup.one_liner,
    stage: startup.stage, country_iso2: startup.country_iso2, city: startup.city, founded_year: startup.founded_year,
    is_incorporated: startup.is_incorporated, registration_country: startup.registration_country,
    founder_count: startup.founder_count, team_size: startup.team_size, sector_slugs: startup.sector_slugs,
    needs: startup.needs, revenue_band: startup.revenue_band, founder_traits: startup.founder_traits,
  };
  return (
    <OnboardingFlow
      mode="edit"
      signedIn
      countries={ref.founderCountries}
      sectors={founderSectors(ref.sectors)}
      initial={{ ...draft, no_website: !draft.website && Boolean(draft.idea_text) }}
    />
  );
}
