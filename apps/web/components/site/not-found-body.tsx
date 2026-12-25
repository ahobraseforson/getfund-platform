import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

/** Friendly "page not found" content, shared by the site and app-wide not-found pages. */
export function NotFoundBody() {
  return (
    <div className="container-page flex min-h-[60dvh] flex-col items-center justify-center pt-36 pb-20 text-center">
      <p className="font-mono text-eyebrow tracking-[0.14em] text-primary uppercase">Error 404</p>
      <h1 className="mt-4 max-w-xl text-h1 font-semibold text-balance">We couldn&apos;t find that page.</h1>
      <p className="mt-4 max-w-md text-lead text-muted-foreground">
        It may have moved, or the listing may have been taken down after its source changed.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/opportunities" className={buttonVariants({ size: "lg" })}><Compass data-icon="inline-start" aria-hidden /> Browse opportunities</Link>
        <Link href="/" className={buttonVariants({ size: "lg", variant: "outline" })}>Go home</Link>
      </div>
    </div>
  );
}
