import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand/site-header";
import { NotFoundBody } from "@/components/site/not-found-body";
import { SiteFooter } from "@/components/site/site-footer";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** Addresses that match no route at all. Same frame as the public site. */
export default function NotFound() {
  return (
    <div className="dark flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="main" className="-mt-[4.75rem] flex-1 sm:-mt-[5rem] lg:-mt-[5.25rem]"><NotFoundBody /></main>
      <SiteFooter />
    </div>
  );
}
