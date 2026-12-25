import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@tvn/shared";
import { Eyebrow } from "@/components/brand/eyebrow";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "About", description: `Why we built ${brand.name}, and how we keep listings accurate.` };

export default function AboutPage() {
  return (
    <div className="pt-32 sm:pt-36">
      <div className="container-page max-w-3xl pb-10">
        <Eyebrow>About</Eyebrow>
        <h1 className="mt-3 text-h1 font-semibold text-balance">Funding information African founders can trust.</h1>
        <p className="mt-6 text-lead text-muted-foreground">
          Good opportunities for African startups are spread across hundreds of websites, PDFs and social posts. Many lists are
          out of date, and it&apos;s hard to tell what you&apos;re actually eligible for. {brand.name} fixes that in one place.
        </p>
      </div>
      <div className="light panel mx-2 py-12 sm:mx-3 sm:py-16">
        <div className="container-page max-w-3xl space-y-10 text-[1.0625rem] leading-relaxed">
          <section>
            <h2 className="text-h2 font-semibold">What we believe</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5">
              <li><strong>Accuracy over volume.</strong> A person checks every listing against the funder&apos;s official page. When something isn&apos;t confirmed, we say so.</li>
              <li><strong>Founders first.</strong> We never take a cut of what you win or raise, and funders can&apos;t pay to rank higher.</li>
              <li><strong>You stay in control.</strong> We help you find, prepare and track. You decide what to send, and you submit it yourself.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-h2 font-semibold">Where we start</h2>
            <p className="mt-4">We&apos;re starting with founders in Ghana and opportunities open across Africa, then growing country by country.</p>
          </section>
          <div className="flex flex-wrap gap-3">
            <Link href="/opportunities" className={buttonVariants({ size: "lg" })}>Browse opportunities</Link>
            <Link href="/#verified" className={buttonVariants({ size: "lg", variant: "outline" })}>How we verify</Link>
          </div>
        </div>
      </div>
      <div className="h-2" />
    </div>
  );
}
