import Link from "next/link";
import { brand } from "@tvn/shared";
import { cn } from "@/lib/utils";

/** Placeholder mark: a navy tile with a green "V" formed by two connected nodes.
 *  Replace with the final logo once the brand identity is commissioned. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill="var(--brand-navy)" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="white" strokeOpacity="0.14" />
      <path d="M9 10.5 16 22l7-11.5" fill="none" stroke="var(--brand-green)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="10.5" r="2.25" fill="white" />
      <circle cx="23" cy="10.5" r="2.25" fill="white" />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
  compact = false,
}: {
  className?: string;
  href?: string;
  /** Mark only (small screens, tight bars). */
  compact?: boolean;
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label={`${brand.name} home`}>
      <LogoMark />
      {!compact && (
        <span className="font-heading text-[1.0625rem] font-semibold tracking-tight whitespace-nowrap">
          The Venture <span className="text-success dark:text-primary">Network</span>
        </span>
      )}
    </Link>
  );
}
