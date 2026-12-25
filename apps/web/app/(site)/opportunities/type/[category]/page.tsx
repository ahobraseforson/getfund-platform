import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Directory, DirectorySkeleton, parseDirectorySearch } from "@/components/site/directory";
import { CATEGORIES, categoryBySlug } from "@/features/opportunities";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/opportunities/type/[category]">): Promise<Metadata> {
  const category = categoryBySlug((await params).category);
  if (!category) return { title: "Not found" };
  return {
    title: `${category.label} for African startups`,
    description: `${category.blurb} Every listing compared with the official source.`,
    alternates: { canonical: `/opportunities/type/${category.slug}` },
  };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/opportunities/type/[category]">) {
  return (
    <div className="pt-32 sm:pt-36">
      <Suspense fallback={<DirectorySkeleton />}>
        <CategoryDirectory params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryDirectory({ params, searchParams }: PageProps<"/opportunities/type/[category]">) {
  const category = categoryBySlug((await params).category);
  if (!category) notFound();
  return <Directory query={{ ...parseDirectorySearch(await searchParams), category: category.slug }} />;
}
