import type { Metadata } from "next";
import { Suspense } from "react";
import { UserRole } from "@tvn/shared";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { changeUserRole, requireAdmin } from "@/features/identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Users" };

const ROLE_HELP: Record<string, string> = {
  founder: "Uses the app",
  editor: "Researches and verifies opportunities",
  admin: "Full access, including settings and roles",
};

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <div className="space-y-8">
      <div>
        <Eyebrow>Admin</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Users and roles</h1>
        <p className="mt-2 text-muted-foreground">
          Editors can verify opportunities (M5). Admins can also change settings and roles. Role changes are logged.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
        <UserList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function UserList({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  const me = await requireAdmin("/admin/users");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";

  const supabase = await createSupabaseServerClient();
  let req = supabase?.from("profiles").select("id, email, full_name, role, created_at").order("created_at", { ascending: false }).limit(50);
  if (req && query) req = req.ilike("email", `%${query.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  const { data: users } = (await req) ?? { data: null };

  return (
    <div className="space-y-4">
      <form role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">Search by email</label>
        <input id="q" name="q" defaultValue={query} placeholder="Search by email" className="h-10 w-full max-w-sm rounded-xl border border-input bg-card px-3 text-sm" />
        <button className="rounded-full border border-border px-4 text-sm hover:bg-muted">Search</button>
      </form>
      <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
        {(users ?? []).map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate font-medium">{u.full_name ?? u.email}</p>
              <p className="truncate text-sm text-muted-foreground">{u.email}</p>
            </div>
            {u.id === me.id ? (
              <Badge variant="info">admin (you)</Badge>
            ) : (
              <ActionForm action={changeUserRole} successMessage="Role updated" className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="user_id" value={u.id} />
                <label htmlFor={`role-${u.id}`} className="sr-only">Role for {u.email}</label>
                <select id={`role-${u.id}`} name="role" defaultValue={u.role} className="h-9 rounded-xl border border-input bg-card px-3 text-sm">
                  {UserRole.values.map((r) => (
                    <option key={r} value={r} title={ROLE_HELP[r]}>{r}</option>
                  ))}
                </select>
                <SubmitButton size="sm" variant="outline">Change</SubmitButton>
              </ActionForm>
            )}
          </li>
        ))}
        {users?.length === 0 && <li className="px-5 py-6 text-sm text-muted-foreground">No users found.</li>}
      </ul>
    </div>
  );
}
