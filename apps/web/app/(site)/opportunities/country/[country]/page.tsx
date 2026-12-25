import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Directory, DirectorySkeleton, parseDirectorySearch } from "@/components/site/directory";
import { countrySlug, getPublicReference } from "@/features/opportunities";

async function findCountry(slug: string) {
  const { founderCountries } = await getPublicReference();
  return founderCountries.find((c) => countrySlug(c.name) === slug);
}

export async function generateMetadata({ params }: PageProps<"/opportunities/country/[country]">): Promise<Metadata> {
  const country = await findCountry((await params).country);
  if (!country) return { title: "Not found" };
  return {
    title: `Funding for startups in ${country.name}`,
    description: `Verified grants, accelerators, competitions and more open to founders in ${country.name}, including Africa-wide and regional calls.`,
    alternates: { canonical: `/opportunities/country/${countrySlug(country.name)}` },
  };
}

export default function CountryPage({ params, searchParams }: PageProps<"/opportunities/country/[country]">) {
  return (
    <div className="pt-32 sm:pt-36">
      <Suspense fallback={<DirectorySkeleton />}>
        <CountryDirectory params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CountryDirectory({ params, searchParams }: PageProps<"/opportunities/country/[country]">) {
  const country = await findCountry((await params).country);
  if (!country) notFound();
  return (
    <Directory
      query={{ ...parseDirectorySearch(await searchParams), country: country.iso2 }}
      intro={`Opportunities open to founders in ${country.name}: calls for ${country.name} specifically, plus regional and Africa-wide ones you can apply to from there.`}
    />
  );
}
