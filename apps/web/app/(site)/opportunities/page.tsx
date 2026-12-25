import type { Metadata } from "next";
import { Suspense } from "react";
import { Directory, DirectorySkeleton, parseDirectorySearch } from "@/components/site/directory";

export const metadata: Metadata = {
  title: "Funding opportunities for African startups",
  description: "Verified grants, accelerators, competitions, fellowships, investors and loans open to African founders. Every listing checked against the official source.",
  alternates: { canonical: "/opportunities" },
};

export default function OpportunitiesPage({ searchParams }: PageProps<"/opportunities">) {
  return (
    <div className="pt-32 sm:pt-36">
      <Suspense fallback={<DirectorySkeleton />}>
        <AllOpportunities searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AllOpportunities({ searchParams }: Pick<PageProps<"/opportunities">, "searchParams">) {
  return <Directory query={parseDirectorySearch(await searchParams)} />;
}
