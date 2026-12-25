import Link from "next/link";
import { brand } from "@tvn/shared";
import { Logo } from "@/components/brand/logo";
import { CATEGORIES } from "@/features/opportunities";
import { FooterWordmark } from "./footer-wordmark";

const GROUPS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Find funding",
    links: [
      { label: "All opportunities", href: "/opportunities" },
      ...CATEGORIES.map((c) => ({ label: c.label, href: `/opportunities/type/${c.slug}` })),
      { label: "Opportunities in Ghana", href: "/opportunities/country/ghana" },
    ],
  },
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "How we verify", href: "/#verified" },
      { label: "Pricing", href: "/pricing" },
      { label: "Get matched", href: "/start" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Questions", href: "/faq" },
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
];

/** Light footer panel with a large faded wordmark (audit §8.1 pattern, our styling). */
export function SiteFooter() {
  return (
    <footer className="light panel relative mx-2 mt-2 mb-2 overflow-hidden sm:mx-3 sm:mb-3">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs space-y-4">
          <Logo />
          <p className="text-sm text-muted-foreground">{brand.tagline} Every listing links to the funder&apos;s official page.</p>
        </div>
        {GROUPS.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <h2 className="eyebrow">{g.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-foreground/80 hover:text-foreground hover:underline hover:underline-offset-4">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container-page flex flex-wrap items-center justify-between gap-3 border-t border-border py-6 text-xs text-muted-foreground">
        <p>© 2026 {brand.name}. An independent guide: we are not the funders, and we never take a cut of what you win or raise.</p>
        <p>Made for African founders · Ghana first</p>
      </div>
      <FooterWordmark />
    </footer>
  );
}
