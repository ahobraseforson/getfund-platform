import type { Metadata } from "next";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser, updateProfile } from "@/features/identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account" };

const COUNTRIES: [string, string][] = [
  ["GH", "Ghana"], ["NG", "Nigeria"], ["KE", "Kenya"], ["ZA", "South Africa"], ["CI", "Côte d'Ivoire"],
  ["SN", "Senegal"], ["RW", "Rwanda"], ["EG", "Egypt"], ["UG", "Uganda"], ["TZ", "Tanzania"],
  ["GB", "United Kingdom"], ["US", "United States"],
];

export default function AccountPage() {
  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <Eyebrow>Account</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Your account</h1>
      </div>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-3xl" />}>
        <ProfileCard />
      </Suspense>
    </div>
  );
}

async function ProfileCard() {
  const user = await requireUser("/app/account");
  const supabase = await createSupabaseServerClient();
  const { data: profile } = (await supabase
    ?.from("profiles")
    .select("full_name, country_iso2, marketing_opt_in")
    .eq("id", user.id)
    .maybeSingle()) ?? { data: null };

  return (
    <Card className="rounded-3xl shadow-card">
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Signed in as {user.email}. To change your email, contact support.</CardDescription>
      </CardHeader>
      <CardContent>
        <ActionForm action={updateProfile} successMessage="Profile saved" className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full name</Label>
            <Input id="full_name" name="full_name" maxLength={120} autoComplete="name" defaultValue={profile?.full_name ?? ""} className="h-11 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country_iso2">Country</Label>
            <select
              id="country_iso2"
              name="country_iso2"
              defaultValue={profile?.country_iso2 ?? ""}
              className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="">Not set</option>
              {COUNTRIES.map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="marketing_opt_in" defaultChecked={profile?.marketing_opt_in ?? false} className="mt-0.5 size-4 accent-green-ink" />
            Email me new funding opportunities and tips
          </label>
          <SubmitButton>Save profile</SubmitButton>
        </ActionForm>
      </CardContent>
    </Card>
  );
}
