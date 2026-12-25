"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, UserRound, X } from "lucide-react";
import { Logo } from "./logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NavItem = { label: string; href: string };

const DEFAULT_NAV: NavItem[] = [
  { label: "Opportunities", href: "/opportunities" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
  { label: "About", href: "/about" },
];

/**
 * Floating pill header (audit §8.1 pattern, our styling).
 * - Hides while scrolling down, returns on scroll up (respects reduced motion via global CSS).
 * - Below lg: a dropdown panel with the primary action first.
 * Always renders in the dark scheme so it reads on both dark and light pages.
 */
/** Header that highlights the current page. Render inside <Suspense> with a plain <SiteHeader /> as the fallback. */
export function CurrentSiteHeader(props: { nav?: NavItem[]; signedIn?: boolean }) {
  return <SiteHeader {...props} pathname={usePathname()} />;
}

export function SiteHeader({ nav = DEFAULT_NAV, signedIn = false, pathname = null }: { nav?: NavItem[]; signedIn?: boolean; pathname?: string | null }) {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const lastY = useRef(0);
  const panelId = useId();
  const section = useHomeSection(pathname === "/" ? nav : []);

  /** The link for the page (or home-page section) you're on. */
  const isActive = (href: string) => {
    const [path, hash] = href.split("#");
    if (!pathname) return false;
    if (hash) return pathname === (path || "/") && section === hash;
    if (path === "/") return false;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const goingDown = y > lastY.current;
      setHidden(goingDown && y > 120);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const primary = signedIn
    ? { label: "Open dashboard", href: "/app" }
    : { label: "Get matched", href: "/start" };

  return (
    <header
      data-hidden={hidden && !open}
      className="dark sticky top-0 z-40 px-3 pt-3 transition-transform duration-300 ease-out data-[hidden=true]:-translate-y-[calc(100%+12px)] sm:px-5 sm:pt-4"
    >
      <div className="container-page relative !px-0">
        <div className="flex h-16 items-center gap-4 rounded-full border border-white/12 bg-navy-deep/85 pr-2 pl-4 text-foreground shadow-float backdrop-blur-md sm:pl-5 lg:h-[4.25rem]">
          <Logo className="mr-auto" />

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className="relative rounded-full px-3.5 py-2 text-sm text-foreground/80 transition-colors hover:bg-white/8 hover:text-foreground aria-[current=page]:bg-white/12 aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 lg:ml-auto">
            {!signedIn && (
              <Link
                href="/signin"
                aria-label="Log in"
                title="Log in"
                className="hidden size-9 items-center justify-center rounded-full border border-white/15 text-foreground/85 transition-colors hover:border-white/30 hover:bg-white/8 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex"
              >
                <UserRound className="size-[1.125rem]" aria-hidden="true" />
              </Link>
            )}
            <Link href={primary.href} className={cn(buttonVariants({ variant: "contrast", size: "sm" }), "hidden sm:inline-flex")}>
              {primary.label}
            </Link>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-full border border-white/15 text-foreground hover:bg-white/8 lg:hidden"
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        <div
          id={panelId}
          hidden={!open}
          className="absolute inset-x-2 top-[calc(100%+8px)] origin-top animate-fade-in rounded-3xl border border-white/12 bg-card p-2 text-foreground shadow-float lg:hidden"
        >
          <Link
            href={primary.href}
            onClick={() => setOpen(false)}
            className={cn(buttonVariants({ size: "lg" }), "w-full")}
          >
            {primary.label}
          </Link>
          <nav aria-label="Main (mobile)">
            <ul className="mt-1">
              {!signedIn && (
                <li className="sm:hidden">
                  <Link href="/signin" onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[0.9375rem] hover:bg-white/6">
                    Log in
                  </Link>
                </li>
              )}
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className="flex items-center justify-between rounded-2xl px-4 py-3 text-[0.9375rem] hover:bg-white/6 aria-[current=page]:bg-primary/12 aria-[current=page]:font-medium aria-[current=page]:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}

/** Which home-page section from the nav (e.g. "#how") is on screen, if any. */
function useHomeSection(nav: NavItem[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  const ids = nav.map((n) => n.href.split("#")[1]).filter((id): id is string => Boolean(id));
  const key = ids.join(",");

  useEffect(() => {
    const els = key.split(",").filter(Boolean).map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        setCurrent(els.find((el) => visible.get(el.id))?.id ?? null);
      },
      // Count a section as "current" while it crosses the middle band of the screen.
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);

  return key ? current : null;
}
