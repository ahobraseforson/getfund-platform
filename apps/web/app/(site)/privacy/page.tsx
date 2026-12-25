import type { Metadata } from "next";
import { Eyebrow } from "@/components/brand/eyebrow";

export const metadata: Metadata = { title: "Privacy notice", robots: { index: false } };

/** Placeholder until the reviewed legal text is ready (roadmap M14, including Ghana's Data Protection Act, 2012 (Act 843)). */
export default function Page() {
  return (
    <div className="pt-32 pb-20 sm:pt-36">
      <div className="container-page max-w-3xl">
        <Eyebrow>Legal</Eyebrow>
        <h1 className="mt-3 text-h1 font-semibold">Privacy notice</h1>
        <p className="mt-6 rounded-2xl border border-white/12 bg-white/[0.04] p-5 text-muted-foreground">
          This page is being written and reviewed before launch. If you have a question in the meantime, contact us through the
          email address on your account confirmation.
        </p>
      </div>
    </div>
  );
}
