import type { MetadataRoute } from "next";
import { CATEGORIES, countrySlug, getPublicReference, listSitemapEntries } from "@/features/opportunities";
import { clientEnv } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const [listings, reference] = await Promise.all([listSitemapEntries(), getPublicReference()]);
  return [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    { url: `${site}/opportunities`, changeFrequency: "daily", priority: 0.9 },
    ...CATEGORIES.map((c) => ({ url: `${site}/opportunities/type/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...reference.founderCountries.map((c) => ({ url: `${site}/opportunities/country/${countrySlug(c.name)}`, changeFrequency: "daily" as const, priority: c.is_launch_market ? 0.8 : 0.5 })),
    { url: `${site}/how-it-works`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site}/pricing`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site}/about`, changeFrequency: "monthly", priority: 0.4 },
    ...listings.map((l) => ({ url: `${site}/opportunities/${l.slug}`, lastModified: new Date(l.updated_at), changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
