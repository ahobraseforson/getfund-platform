import type { MetadataRoute } from "next";
import { clientEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/app", "/auth", "/dev", "/start", "/signin"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
