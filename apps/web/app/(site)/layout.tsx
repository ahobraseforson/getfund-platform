import { Suspense } from "react";
import { CurrentSiteHeader, SiteHeader } from "@/components/brand/site-header";
import { SiteFooter } from "@/components/site/site-footer";

/** Public marketing and directory pages: dark navy canvas, floating header, light footer panel. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="dark flex min-h-dvh flex-col bg-background text-foreground">
      <Suspense fallback={<SiteHeader />}>
        <CurrentSiteHeader />
      </Suspense>
      <main id="main" className="-mt-[4.75rem] flex-1 sm:-mt-[5rem] lg:-mt-[5.25rem]">{children}</main>
      <SiteFooter />
    </div>
  );
}
