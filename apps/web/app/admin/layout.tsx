import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

const NAV = [
  { label: "Overview", href: "/admin" },
  { label: "Opportunities", href: "/admin/opportunities" },
  { label: "AI inbox", href: "/admin/candidates" },
  { label: "Sources", href: "/admin/sources" },
  { label: "Reports", href: "/admin/reports" },
  { label: "Settings", href: "/admin/settings" },
  { label: "Users", href: "/admin/users" },
];

/** Every admin page calls requireStaff/requireAdmin itself; this layout is only the frame. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AppShell nav={NAV} area="admin">{children}</AppShell>;
}
