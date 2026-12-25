import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const NAV = [
  { label: "Dashboard", href: "/app" },
  { label: "Startup profile", href: "/app/profile" },
  { label: "Account", href: "/app/account" },
];

export default function FounderLayout({ children }: LayoutProps<"/app">) {
  return <AppShell nav={NAV} area="app">{children}</AppShell>;
}
