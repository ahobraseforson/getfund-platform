import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CheckCircle2, Compass, Pencil } from "lucide-react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/features/identity";
import { getPublicReference } from "@/features/opportunities";
import { NEED_OPTIONS, STAGE_OPTIONS, getMyStartup } from "@/features/startups";
import { cn } from "@/lib/utils";

/** Founder dashboard: profile status now; matches (M9) and tracking (M10) later. */
export default function DashboardPage({ searchParams }: PageProps<"/app">) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full rounded-3xl" />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/app">, "searchParams">) {
  const user = await requireUser("/app");
  const [sp, startup, ref] = await Promise.all([searchParams, getMyStartup(), getPublicReference()]);
  const firstName = user.fullName?.split(" ")[0];
  const notice = sp.welcome ? "Your profile is saved." : sp.saved ? "Your changes are saved." : null;

  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Dashboard</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Welcome{firstName ? `, ${firstName}` : ""}.</h1>
        <p className="mt-2 text-lead text-muted-foreground">You&apos;re signed in as {user.email}.</p>
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden /> {notice}
        </p>
      )}

      {startup ? (
        <Card className="rounded-3xl shadow-card">
          <CardHeader>
            <CardTitle className="text-h3">{startup.name}</CardTitle>
            <CardDescription>
              {[
                STAGE_OPTIONS.find((s) => s.value === startup.stage)?.label,
                ref.countries.find((c) => c.iso2 === startup.country_iso2)?.name,
                startup.sector_slugs?.map((s) => ref.sectors.find((x) => x.slug === s)?.name ?? s).join(", "),
              ].filter(Boolean).join(" · ")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {startup.needs && startup.needs.length > 0 && (
              <p className="text-sm">
                <span className="text-muted-foreground">Looking for: </span>
                {startup.needs.map((n) => NEED_OPTIONS.find((o) => o.value === n)?.label ?? n).join(", ")}
              </p>
            )}
            <Link href="/app/profile" className={buttonVariants({ variant: "outline" })}><Pencil data-icon="inline-start" aria-hidden /> Edit profile</Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-3xl border-primary/40 shadow-card">
          <CardHeader>
            <CardTitle className="text-h3">Tell us about your startup</CardTitle>
            <CardDescription>About two minutes. We use it to match you with funding that fits.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/start" className={buttonVariants({ size: "lg" })}>Start your profile <ArrowRight data-icon="inline-end" aria-hidden /></Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-3xl shadow-card">
          <CardHeader>
            <CardTitle>Your matches</CardTitle>
            <CardDescription>Personal matching against every requirement is coming next. For now, browse every live listing.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/opportunities" className={cn(buttonVariants({ variant: "outline" }))}><Compass data-icon="inline-start" aria-hidden /> Browse opportunities</Link>
          </CardContent>
        </Card>
        <Card className="rounded-3xl shadow-card">
          <CardHeader>
            <CardTitle>Saved and tracking</CardTitle>
            <CardDescription>Save opportunities and track deadlines and applications. Coming soon.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
