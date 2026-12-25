import Link from "next/link";
import { Suspense } from "react";
import { LogOut, Shield } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { getCurrentUser, signOut } from "@/features/identity";

export type ShellNavItem = { label: string; href: string };

/** Signed-in frame shared by /app and /admin. User-specific parts stream in under Suspense. */
export function AppShell({
  nav,
  area,
  children,
}: {
  nav: ShellNavItem[];
  area: "app" | "admin";
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="dark sticky top-0 z-40 border-b border-border bg-navy-deep/95 text-foreground backdrop-blur">
        <div className="container-page flex h-16 items-center gap-6">
          <Logo href={area === "admin" ? "/admin" : "/app"} compact />
          {area === "admin" && <span className="eyebrow text-primary">Admin</span>}
          <nav aria-label={area === "admin" ? "Admin" : "Main"} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-full px-3 py-1.5 text-sm whitespace-nowrap text-foreground/80 hover:bg-white/8 hover:text-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
          <Suspense fallback={<Skeleton className="h-9 w-28 rounded-full" />}>
            <UserMenu area={area} />
          </Suspense>
        </div>
      </header>
      <main id="main" className="container-page flex-1 py-10">{children}</main>
    </div>
  );
}

async function UserMenu({ area }: { area: "app" | "admin" }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const isStaff = user.role === "admin" || user.role === "editor";
  return (
    <div className="flex items-center gap-2">
      {isStaff && area === "app" && (
        <Link href="/admin" className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-foreground/80 hover:text-foreground sm:inline-flex">
          <Shield className="size-4" aria-hidden /> Admin
        </Link>
      )}
      {area === "admin" && (
        <Link href="/app" className="hidden rounded-full px-3 py-1.5 text-sm text-foreground/80 hover:text-foreground sm:inline-flex">
          Founder view
        </Link>
      )}
      <span className="hidden max-w-48 truncate text-sm text-muted-foreground md:inline" title={user.email ?? undefined}>
        {user.fullName ?? user.email}
      </span>
      <form action={signOut}>
        <Button type="submit" variant="ghost" size="sm">
          <LogOut data-icon="inline-start" aria-hidden /> Sign out
        </Button>
      </form>
    </div>
  );
}
