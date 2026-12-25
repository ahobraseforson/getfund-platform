-- M3: identity (profiles, roles), app settings, audit log.
-- Design: docs/database-schema.md §2.2, §2.9, §5 and docs/technical-architecture.md §14.

-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────
create type public.user_role as enum ('founder', 'editor', 'admin');

-- ─────────────────────────────────────────────────────────────
-- Shared helpers
-- ─────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Profiles (one per auth user)
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  avatar_url text check (char_length(avatar_url) <= 2048),
  role public.user_role not null default 'founder',
  country_iso2 char(2),
  locale text not null default 'en' check (locale in ('en', 'fr')),
  timezone text not null default 'Africa/Accra',
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per user. Role changes are admin-only and audited.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile when a user signs up (email code or Google).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, marketing_opt_in)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profile email in sync when the auth email changes.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Role helpers. SECURITY DEFINER so RLS policies can call them without recursion.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role in ('editor', 'admin') from public.profiles where id = (select auth.uid())), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin' from public.profiles where id = (select auth.uid())), false);
$$;

-- RLS: users read and edit their own profile; staff read all; only admins change roles.
alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "profiles: staff read all" on public.profiles
  for select to authenticated using ((select public.is_staff()));

create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "profiles: admin update all" on public.profiles
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Column privileges: founders may only edit these columns of their own row.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, avatar_url, country_iso2, locale, timezone, marketing_opt_in) on public.profiles to authenticated;

-- Role changes go through this function (admin-only, audited).
create or replace function public.set_user_role(target uuid, new_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change roles' using errcode = '42501';
  end if;
  if target = (select auth.uid()) and new_role <> 'admin' then
    raise exception 'Admins cannot remove their own admin role' using errcode = '42501';
  end if;
  select role into old_role from public.profiles where id = target for update;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  update public.profiles set role = new_role where id = target;
  insert into public.audit_logs (actor_id, action, entity, entity_id, diff)
  values ((select auth.uid()), 'role.change', 'profile', target::text,
          jsonb_build_object('from', old_role, 'to', new_role));
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Audit log
-- ─────────────────────────────────────────────────────────────
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  at timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs (entity, entity_id, at desc);

alter table public.audit_logs enable row level security;

create policy "audit_logs: admin read" on public.audit_logs
  for select to authenticated using ((select public.is_admin()));
-- No insert/update/delete policies: rows are written only by SECURITY DEFINER functions and triggers.

-- ─────────────────────────────────────────────────────────────
-- App settings (feature flags and runtime config; never secrets)
-- ─────────────────────────────────────────────────────────────
create table public.app_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_.]*$'),
  value jsonb not null,
  description text,
  is_public boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table public.app_settings is 'Admin-editable flags and thresholds. Secrets live in environment variables, never here.';

create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

create or replace function public.audit_app_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_id, action, entity, entity_id, diff)
  values ((select auth.uid()), 'setting.update', 'app_setting', new.key,
          jsonb_build_object('from', old.value, 'to', new.value));
  return new;
end;
$$;

create trigger app_settings_audit
  after update on public.app_settings
  for each row when (old.value is distinct from new.value)
  execute function public.audit_app_settings();

alter table public.app_settings enable row level security;

create policy "app_settings: public read" on public.app_settings
  for select to anon, authenticated using (is_public);

create policy "app_settings: staff read all" on public.app_settings
  for select to authenticated using ((select public.is_staff()));

create policy "app_settings: admin update" on public.app_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Seed defaults. Keep in sync with apps/web/features/settings/registry.ts (a unit test checks the keys).
insert into public.app_settings (key, value, description, is_public) values
  ('billing.enabled',             'false', 'Turn on Pro checkout. Leave off until the Paystack merchant account is approved.', true),
  ('billing.paystack_mode',       '"test"', 'Paystack mode: test or live.', false),
  ('billing.usd_enabled',         'false', 'Allow USD prices. Off until merchant eligibility and settlement are confirmed.', true),
  ('billing.grace_days',          '3', 'Days of Pro access after a failed renewal before downgrading to Free.', false),
  ('ai.daily_spend_cap_usd',      '20', 'Pause AI features for everyone when today''s AI spend reaches this amount (USD).', false),
  ('ai.per_user_daily_cap_usd',   '1', 'Pause AI features for one user when their AI spend today reaches this amount (USD).', false),
  ('data.stale_after_days',       '30', 'Mark a verified opportunity for re-verification after this many days.', false),
  ('data.closing_soon_days',      '14', 'Show "Closing soon" when the deadline is this many days away or fewer.', true),
  ('signup.turnstile_enabled',    'true', 'Require the Cloudflare Turnstile check on sign-in (only if a site key is configured).', true),
  ('signup.block_disposable_email','true', 'Block sign-ups from disposable email domains.', false)
on conflict (key) do nothing;
