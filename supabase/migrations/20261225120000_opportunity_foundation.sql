-- M4: opportunity data foundation.
-- Design: docs/database-schema.md §1, §2.1, §2.3, §4, §5 and docs/technical-architecture.md §12.
--
-- The key ideas:
--  * Six human checks per listing. Each stores a hash of the value that was checked,
--    so a check stops counting the moment that value changes.
--  * Three independent statuses: verification (computed from the checks), expiration
--    (computed from the deadline) and visibility (set by staff).
--  * Publish gate (B-05 default): a listing is publicly visible only when the official
--    source, deadline and apply link checks are all currently valid.

create extension if not exists pg_trgm with schema extensions;

-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────
create type public.opportunity_type as enum ('grant', 'accelerator', 'incubator', 'competition', 'fellowship', 'investor', 'loan', 'prize', 'program', 'other');
create type public.verification_status as enum ('unverified', 'partially_verified', 'verified', 'needs_reverification');
create type public.expiration_status as enum ('open', 'closing_soon', 'expired', 'unknown');
create type public.visibility_status as enum ('hidden', 'public');
create type public.verification_check as enum ('official_source', 'funding_amount', 'application_deadline', 'eligibility_requirements', 'geographic_restrictions', 'application_url');
create type public.window_status as enum ('open', 'rolling', 'upcoming', 'closed', 'unknown');
create type public.fee_status as enum ('yes', 'no', 'unknown');
create type public.delivery_format as enum ('remote', 'in_person', 'hybrid', 'unknown');
create type public.apply_path_kind as enum ('form', 'account', 'email', 'offline', 'outreach', 'closed', 'unknown');
create type public.amount_kind as enum ('grant', 'equity_investment', 'loan', 'prize', 'in_kind', 'credits', 'mixed', 'unknown');
create type public.constraint_kind as enum ('country', 'region', 'stage', 'sector', 'entity_required', 'revenue_cap', 'company_age', 'founder_identity', 'individual_only', 'team_size', 'prerequisite', 'other');
create type public.opportunity_flag as enum ('stale', 'source_changed', 'reported', 'broken_link', 'missing_amount', 'missing_deadline', 'missing_eligibility', 'missing_apply_url', 'possibly_expired', 'duplicate_suspect');
create type public.startup_stage as enum ('idea', 'pre_seed', 'seed', 'series_a', 'series_b_plus');
create type public.source_kind as enum ('org_site', 'gov_portal', 'accelerator', 'foundation', 'investor', 'dfi', 'other');
create type public.candidate_status as enum ('new', 'promoted', 'duplicate', 'rejected');
create type public.candidate_origin as enum ('source_crawl', 'web_discovery', 'manual', 'report');
create type public.report_status as enum ('open', 'resolved', 'rejected');

-- ─────────────────────────────────────────────────────────────
-- Reference data (region-ready)
-- ─────────────────────────────────────────────────────────────
create table public.regions (
  code text primary key check (code ~ '^[a-z][a-z_]*$'),
  name text not null,
  parent_code text references public.regions (code)
);

create table public.currencies (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  name text not null,
  usd_rate numeric(20, 10) check (usd_rate > 0),
  rate_at timestamptz
);
comment on column public.currencies.usd_rate is 'US dollars per 1 unit of this currency. Filled by a rates job later.';

create table public.countries (
  iso2 text primary key check (iso2 ~ '^[A-Z]{2}$'),
  name text not null,
  region_codes text[] not null default '{}',
  currency text references public.currencies (code),
  is_launch_market boolean not null default false
);

create table public.sectors (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  parent_slug text references public.sectors (slug)
);

-- ─────────────────────────────────────────────────────────────
-- Organizations and opportunities
-- ─────────────────────────────────────────────────────────────
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  website text check (website ~* '^https?://'),
  logo_url text check (logo_url ~* '^https://'),
  country_iso2 text references public.countries (iso2),
  kind text check (char_length(kind) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger organizations_set_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  organization_id uuid references public.organizations (id) on delete set null,
  type public.opportunity_type not null,
  title text not null check (char_length(title) between 3 and 200),
  summary text check (char_length(summary) <= 2000),
  summary_is_ai boolean not null default false,

  -- Links
  official_url text check (official_url ~* '^https?://'),
  apply_url text check (apply_url ~* '^https?://'),
  apply_path public.apply_path_kind not null default 'unknown',

  -- Status: verification_status, verified_checks, publish_ready and expiration_status are
  -- computed by the opportunities_compute trigger; values written directly are overwritten.
  verification_status public.verification_status not null default 'unverified',
  verified_checks public.verification_check[] not null default '{}',
  publish_ready boolean not null default false,
  expiration_status public.expiration_status not null default 'unknown',
  visibility public.visibility_status not null default 'hidden',
  published_at timestamptz,
  archived_at timestamptz,

  -- Application window
  window_status public.window_status not null default 'unknown',
  opens_at timestamptz,
  deadline timestamptz,
  deadline_tz text,
  is_rolling boolean not null default false,

  -- Money
  amount_min numeric(16, 2) check (amount_min >= 0),
  amount_max numeric(16, 2) check (amount_max >= 0),
  currency text references public.currencies (code),
  amount_usd_min numeric(16, 2),
  amount_usd_max numeric(16, 2),
  amount_note text check (char_length(amount_note) <= 300),
  amount_kind public.amount_kind not null default 'unknown',
  equity_percent numeric(5, 2) check (equity_percent between 0 and 100),
  equity_stated boolean not null default false,
  fee public.fee_status not null default 'unknown',
  constraint opportunities_amount_range check (amount_min is null or amount_max is null or amount_max >= amount_min),

  -- Delivery
  format public.delivery_format not null default 'unknown',
  city text,
  country_iso2 text references public.countries (iso2),
  languages text[] not null default '{en}',

  -- Eligibility (codes are validated by the trigger: arrays can't have foreign keys)
  eligible_country_iso2 text[] not null default '{}',
  eligible_region_codes text[] not null default '{}',
  stages public.startup_stage[] not null default '{}',
  sector_slugs text[] not null default '{}',

  -- Provenance
  last_verified_at timestamptz,
  last_verified_by uuid references auth.users (id) on delete set null,
  flags public.opportunity_flag[] not null default '{}',
  featured_rank int,
  status_refreshed_at timestamptz,
  search tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(summary, '')), 'B')
  ) stored,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.opportunities is 'Funding listings. Public only when visibility = public AND publish_ready (see opportunities_compute).';

create table public.opportunity_sources (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  url text not null check (url ~* '^https?://'),
  is_primary boolean not null default false,
  last_checked_at timestamptz,
  content_hash text,
  created_at timestamptz not null default now(),
  unique (opportunity_id, url)
);
create unique index opportunity_sources_one_primary on public.opportunity_sources (opportunity_id) where is_primary;

create table public.opportunity_cycles (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  label text not null check (char_length(label) <= 80),
  opens_at timestamptz,
  deadline timestamptz,
  created_at timestamptz not null default now()
);

create table public.eligibility_requirements (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  kind public.constraint_kind not null,
  value jsonb not null,
  quote text check (char_length(quote) <= 2000),
  is_hard boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);
comment on column public.eligibility_requirements.quote is 'Verbatim text from the official source that supports this requirement.';

create table public.opportunity_field_verifications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  check_kind public.verification_check not null,
  value_hash text not null,
  verified_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz not null default now(),
  source_url text check (source_url ~* '^https?://'),
  note text check (char_length(note) <= 1000),
  unique (opportunity_id, check_kind)
);
comment on table public.opportunity_field_verifications is 'Written only via verify_opportunity_check(); value_hash pins the exact value a person confirmed.';

create table public.opportunity_changes (
  id bigint generated always as identity primary key,
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  field text not null,
  old_value jsonb,
  new_value jsonb,
  changed_by uuid references auth.users (id) on delete set null,
  changed_at timestamptz not null default now(),
  reason text
);

create table public.opportunity_reports (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  reporter_id uuid references auth.users (id) on delete set null default auth.uid(),
  message text not null check (char_length(message) between 5 and 2000),
  status public.report_status not null default 'open',
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Ingestion (staff only; used from M5)
-- ─────────────────────────────────────────────────────────────
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  url text not null unique check (url ~* '^https?://'),
  kind public.source_kind not null default 'other',
  country_iso2 text references public.countries (iso2),
  crawl_every_days int not null default 7 check (crawl_every_days between 1 and 365),
  last_crawled_at timestamptz,
  last_content_hash text,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger sources_set_updated_at before update on public.sources
  for each row execute function public.set_updated_at();

create table public.source_snapshots (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.sources (id) on delete cascade,
  url text not null,
  fetched_at timestamptz not null default now(),
  http_status int,
  content_hash text,
  storage_path text
);

create table public.extraction_candidates (
  id uuid primary key default gen_random_uuid(),
  origin public.candidate_origin not null,
  source_id uuid references public.sources (id) on delete set null,
  snapshot_id uuid references public.source_snapshots (id) on delete set null,
  discovered_url text,
  extracted jsonb not null default '{}',
  missing_fields text[] not null default '{}',
  possibly_expired boolean not null default false,
  model text,
  status public.candidate_status not null default 'new',
  opportunity_id uuid references public.opportunities (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
comment on column public.extraction_candidates.extracted is 'AI output. Each field is {value, quote, confidence}. Never shown to founders.';

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────
create index opportunities_listed_idx on public.opportunities (expiration_status, deadline)
  where visibility = 'public' and publish_ready and archived_at is null;
create index opportunities_search_idx on public.opportunities using gin (search);
create index opportunities_title_trgm_idx on public.opportunities using gin (title extensions.gin_trgm_ops);
create index opportunities_countries_idx on public.opportunities using gin (eligible_country_iso2);
create index opportunities_regions_idx on public.opportunities using gin (eligible_region_codes);
create index opportunities_stages_idx on public.opportunities using gin (stages);
create index opportunities_sectors_idx on public.opportunities using gin (sector_slugs);
create index opportunities_org_idx on public.opportunities (organization_id);
create index opportunity_changes_opp_idx on public.opportunity_changes (opportunity_id, changed_at desc);
create index opportunity_reports_open_idx on public.opportunity_reports (created_at desc) where status = 'open';
create index eligibility_requirements_opp_idx on public.eligibility_requirements (opportunity_id, position);
create index opportunity_cycles_opp_idx on public.opportunity_cycles (opportunity_id, deadline);
create index extraction_candidates_new_idx on public.extraction_candidates (created_at desc) where status = 'new';

-- ─────────────────────────────────────────────────────────────
-- Helpers
-- ─────────────────────────────────────────────────────────────

-- Read an integer setting with a fallback (settings are not all readable by every role).
create or replace function public.setting_int(p_key text, p_default int)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select case when jsonb_typeof(value) = 'number' then (value #>> '{}')::numeric::int end
       from public.app_settings where key = p_key),
    p_default);
$$;

-- Turn a title into a URL slug: "Tony Elumelu Foundation 2027!" → "tony-elumelu-foundation-2027".
create or replace function public.slugify(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(trim(both '-' from regexp_replace(lower(coalesce(p_text, '')), '[^a-z0-9]+', '-', 'g')), 100);
$$;

-- Canonical text of the value behind one check. Timestamps use epoch seconds so the
-- result does not depend on the session time zone. NULL is written as '~'.
create or replace function public.opportunity_check_value(o public.opportunities, c public.verification_check)
returns text
language sql
stable
set search_path = ''
as $$
  select case c
    when 'official_source' then
      coalesce(o.official_url, '~')
    when 'funding_amount' then concat_ws('|',
      coalesce(o.amount_min::text, '~'), coalesce(o.amount_max::text, '~'), coalesce(o.currency, '~'),
      o.amount_kind::text, coalesce(o.amount_note, '~'), coalesce(o.equity_percent::text, '~'),
      o.equity_stated::text, o.fee::text)
    when 'application_deadline' then concat_ws('|',
      coalesce(extract(epoch from o.deadline)::text, '~'), coalesce(o.deadline_tz, '~'),
      o.is_rolling::text, o.window_status::text, coalesce(extract(epoch from o.opens_at)::text, '~'))
    when 'eligibility_requirements' then concat_ws('|',
      array_to_string(array(select s::text from unnest(o.stages) s order by 1), ','),
      array_to_string(array(select s from unnest(o.sector_slugs) s order by 1), ','),
      coalesce((select string_agg(r.kind::text || ':' || r.value::text || ':' || r.is_hard::text, ';'
                                  order by r.kind, r.value::text, r.is_hard)
                  from public.eligibility_requirements r where r.opportunity_id = o.id), '~'))
    when 'geographic_restrictions' then concat_ws('|',
      array_to_string(array(select s from unnest(o.eligible_country_iso2) s order by 1), ','),
      array_to_string(array(select s from unnest(o.eligible_region_codes) s order by 1), ','))
    when 'application_url' then concat_ws('|', coalesce(o.apply_url, '~'), o.apply_path::text)
  end;
$$;

create or replace function public.opportunity_check_hash(o public.opportunities, c public.verification_check)
returns text
language sql
stable
set search_path = ''
as $$
  select md5(public.opportunity_check_value(o, c));
$$;

-- Expiration from the application window. Pure function, so it is easy to test.
create or replace function public.compute_expiration_status(
  p_deadline timestamptz, p_is_rolling boolean, p_window public.window_status, p_closing_soon_days int, p_now timestamptz default now())
returns public.expiration_status
language sql
immutable
set search_path = ''
as $$
  select case
    when p_window = 'closed' then 'expired'
    when p_deadline is not null and p_deadline < p_now then 'expired'
    when p_deadline is not null and p_deadline <= p_now + make_interval(days => p_closing_soon_days) then 'closing_soon'
    when p_deadline is not null then 'open'
    when p_is_rolling or p_window in ('open', 'rolling') then 'open'
    else 'unknown'
  end::public.expiration_status;
$$;

-- Checks needed before a listing can be public (B-05 default).
create or replace function public.publish_required_checks()
returns public.verification_check[]
language sql
immutable
set search_path = ''
as $$
  select array['official_source', 'application_deadline', 'application_url']::public.verification_check[];
$$;

-- ─────────────────────────────────────────────────────────────
-- The compute trigger: statuses, gate, validation, slug
-- ─────────────────────────────────────────────────────────────
create or replace function public.opportunities_compute()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_valid public.verification_check[];
  v_oldest timestamptz;
  v_latest_by uuid;
  v_n int;
  v_bad text[];
  v_base text;
  -- Columns maintained by the system; changing only these is not an "edit".
  v_system text[] := array['updated_at', 'verification_status', 'verified_checks', 'publish_ready', 'expiration_status',
                           'last_verified_at', 'last_verified_by', 'search', 'status_refreshed_at', 'published_at'];
begin
  if tg_op = 'UPDATE' and (to_jsonb(new) - v_system) is distinct from (to_jsonb(old) - v_system) then
    new.updated_at := now();
  end if;

  -- Validate codes held in arrays (no foreign keys possible).
  select array_agg(c) into v_bad from unnest(new.eligible_country_iso2) c
    where not exists (select 1 from public.countries k where k.iso2 = c);
  if v_bad is not null then
    raise exception 'Unknown country code(s): %', array_to_string(v_bad, ', ') using errcode = '23503';
  end if;
  select array_agg(c) into v_bad from unnest(new.eligible_region_codes) c
    where not exists (select 1 from public.regions r where r.code = c);
  if v_bad is not null then
    raise exception 'Unknown region code(s): %', array_to_string(v_bad, ', ') using errcode = '23503';
  end if;
  select array_agg(c) into v_bad from unnest(new.sector_slugs) c
    where not exists (select 1 from public.sectors s where s.slug = c);
  if v_bad is not null then
    raise exception 'Unknown sector(s): %', array_to_string(v_bad, ', ') using errcode = '23503';
  end if;

  -- Slug: derived from the title when not given; a short suffix keeps it unique.
  if new.slug is null or new.slug = '' then
    v_base := nullif(public.slugify(new.title), '');
    new.slug := coalesce(v_base, 'opportunity');
    if exists (select 1 from public.opportunities where slug = new.slug and id <> new.id) then
      new.slug := left(new.slug, 112) || '-' || substr(md5(gen_random_uuid()::text), 1, 6);
    end if;
  end if;

  -- Checks whose stored hash still matches the current value.
  select coalesce(array_agg(v.check_kind order by v.check_kind), '{}'),
         min(v.verified_at),
         (array_agg(v.verified_by order by v.verified_at desc))[1]
    into v_valid, v_oldest, v_latest_by
    from public.opportunity_field_verifications v
   where v.opportunity_id = new.id
     and v.value_hash = public.opportunity_check_hash(new, v.check_kind);
  v_n := cardinality(v_valid);

  new.verified_checks := v_valid;
  new.last_verified_at := v_oldest;
  new.last_verified_by := v_latest_by;
  new.verification_status := case
    when v_n = 6 and (v_oldest < now() - make_interval(days => public.setting_int('data.stale_after_days', 30))
                      or 'source_changed' = any (new.flags)) then 'needs_reverification'
    when v_n = 6 then 'verified'
    when v_n > 0 then 'partially_verified'
    else 'unverified'
  end::public.verification_status;

  new.expiration_status := public.compute_expiration_status(
    new.deadline, new.is_rolling, new.window_status, public.setting_int('data.closing_soon_days', 14));

  -- Archived listings are never public.
  if new.archived_at is not null then
    new.visibility := 'hidden';
  end if;

  new.publish_ready := new.archived_at is null and v_valid @> public.publish_required_checks();

  -- Block the hidden → public switch until the gate is met. A listing that is already
  -- public and loses a check stays "public" but drops out of view (publish_ready = false)
  -- until it is re-verified, so nothing changes silently for staff.
  if new.visibility = 'public' and not new.publish_ready
     and (tg_op = 'INSERT' or old.visibility is distinct from 'public') then
    raise exception 'Cannot publish yet: confirm the official source, deadline and apply link first'
      using errcode = 'P0001', hint = 'Missing checks: ' ||
        array_to_string(array(select unnest(public.publish_required_checks()) except select unnest(v_valid)), ', ');
  end if;

  if new.visibility = 'public' and (tg_op = 'INSERT' or old.visibility is distinct from 'public') then
    new.published_at := coalesce(new.published_at, now());
  end if;

  return new;
end;
$$;

create trigger opportunities_compute
  before insert or update on public.opportunities
  for each row execute function public.opportunities_compute();

-- Change history: one row per changed field (computed/system columns excluded).
create or replace function public.opportunities_log_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.opportunity_changes (opportunity_id, field, old_value, new_value, changed_by)
  select new.id, n.key, o.value, n.value, (select auth.uid())
    from jsonb_each(to_jsonb(new)) n
    join jsonb_each(to_jsonb(old)) o using (key)
   where n.value is distinct from o.value
     and n.key not in ('updated_at', 'verification_status', 'verified_checks', 'publish_ready', 'expiration_status',
                       'last_verified_at', 'last_verified_by', 'search', 'status_refreshed_at', 'published_at');
  return null;
end;
$$;

create trigger opportunities_log_changes
  after update on public.opportunities
  for each row execute function public.opportunities_log_changes();

-- When checks or eligibility rows change, recompute the parent listing.
create or replace function public.touch_parent_opportunity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.opportunities
     set status_refreshed_at = now()
   where id in (
     select (case when tg_op = 'DELETE' then old.opportunity_id else new.opportunity_id end)
     union
     select (case when tg_op = 'UPDATE' then old.opportunity_id end));
  return null;
end;
$$;

create trigger field_verifications_touch
  after insert or update or delete on public.opportunity_field_verifications
  for each row execute function public.touch_parent_opportunity();

create trigger eligibility_requirements_touch
  after insert or update or delete on public.eligibility_requirements
  for each row execute function public.touch_parent_opportunity();

-- ─────────────────────────────────────────────────────────────
-- Staff functions
-- ─────────────────────────────────────────────────────────────

-- Record that a person checked one of the six items against the official source.
create or replace function public.verify_opportunity_check(
  p_opportunity uuid, p_check public.verification_check, p_source_url text default null, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.opportunities;
  v_hash text;
begin
  if not public.is_staff() then
    raise exception 'Only editors and admins can verify listings' using errcode = '42501';
  end if;
  select * into o from public.opportunities where id = p_opportunity for update;
  if not found then
    raise exception 'Opportunity not found' using errcode = 'P0002';
  end if;
  if p_check = 'official_source' and o.official_url is null then
    raise exception 'Add the official URL before verifying the official source' using errcode = '23514';
  end if;
  if p_check = 'application_url' and o.apply_url is null and o.apply_path not in ('email', 'offline', 'outreach', 'closed') then
    raise exception 'Add the apply link (or set how to apply) before verifying it' using errcode = '23514';
  end if;

  v_hash := public.opportunity_check_hash(o, p_check);
  insert into public.opportunity_field_verifications (opportunity_id, check_kind, value_hash, verified_by, verified_at, source_url, note)
  values (p_opportunity, p_check, v_hash, (select auth.uid()), now(), coalesce(p_source_url, o.official_url), p_note)
  on conflict (opportunity_id, check_kind) do update
    set value_hash = excluded.value_hash, verified_by = excluded.verified_by, verified_at = excluded.verified_at,
        source_url = excluded.source_url, note = excluded.note;

  insert into public.opportunity_changes (opportunity_id, field, new_value, changed_by, reason)
  values (p_opportunity, 'check:' || p_check, jsonb_build_object('verified', true, 'value', public.opportunity_check_value(o, p_check)),
          (select auth.uid()), p_note);
end;
$$;

create or replace function public.unverify_opportunity_check(p_opportunity uuid, p_check public.verification_check, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Only editors and admins can change verification' using errcode = '42501';
  end if;
  delete from public.opportunity_field_verifications where opportunity_id = p_opportunity and check_kind = p_check;
  if found then
    insert into public.opportunity_changes (opportunity_id, field, new_value, changed_by, reason)
    values (p_opportunity, 'check:' || p_check, jsonb_build_object('verified', false), (select auth.uid()), p_reason);
  end if;
end;
$$;

-- Daily: re-evaluate expiration and staleness. Returns the number of listings refreshed.
create or replace function public.refresh_opportunity_statuses()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  update public.opportunities
     set status_refreshed_at = now()
   where archived_at is null
     and (expiration_status <> 'expired' or verification_status = 'verified');
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.refresh_opportunity_statuses() from public, anon, authenticated;
-- Internal helper; settings are read through it by triggers, not by clients.
revoke execute on function public.setting_int(text, int) from public, anon, authenticated;

-- Is this listing visible to the public? Used by child-table policies.
create or replace function public.opportunity_is_listed(p_opportunity uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.opportunities
     where id = p_opportunity and visibility = 'public' and publish_ready and archived_at is null);
$$;

-- ─────────────────────────────────────────────────────────────
-- Row-level security
-- ─────────────────────────────────────────────────────────────
alter table public.regions enable row level security;
alter table public.currencies enable row level security;
alter table public.countries enable row level security;
alter table public.sectors enable row level security;
alter table public.organizations enable row level security;
alter table public.opportunities enable row level security;
alter table public.opportunity_sources enable row level security;
alter table public.opportunity_cycles enable row level security;
alter table public.eligibility_requirements enable row level security;
alter table public.opportunity_field_verifications enable row level security;
alter table public.opportunity_changes enable row level security;
alter table public.opportunity_reports enable row level security;
alter table public.sources enable row level security;
alter table public.source_snapshots enable row level security;
alter table public.extraction_candidates enable row level security;

-- Reference data: everyone reads, admins write.
do $$
declare t text;
begin
  foreach t in array array['regions', 'currencies', 'countries', 'sectors'] loop
    execute format('create policy "%1$s: public read" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('create policy "%1$s: admin write" on public.%1$I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

-- Organizations: everyone reads, staff write.
create policy "organizations: public read" on public.organizations for select to anon, authenticated using (true);
create policy "organizations: staff write" on public.organizations for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- Opportunities: the public sees listed rows; staff see and edit everything; only admins delete.
create policy "opportunities: public read listed" on public.opportunities for select to anon, authenticated
  using (visibility = 'public' and publish_ready and archived_at is null);
create policy "opportunities: staff read" on public.opportunities for select to authenticated using ((select public.is_staff()));
create policy "opportunities: staff insert" on public.opportunities for insert to authenticated with check ((select public.is_staff()));
create policy "opportunities: staff update" on public.opportunities for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "opportunities: admin delete" on public.opportunities for delete to authenticated using ((select public.is_admin()));

-- Public child tables follow their listing.
do $$
declare t text;
begin
  foreach t in array array['opportunity_sources', 'opportunity_cycles', 'eligibility_requirements'] loop
    execute format('create policy "%1$s: public read listed" on public.%1$I for select to anon, authenticated using (public.opportunity_is_listed(opportunity_id))', t);
    execute format('create policy "%1$s: staff all" on public.%1$I for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
  end loop;
end $$;

-- Verification records and history: staff read only (writes go through functions and triggers).
create policy "field_verifications: staff read" on public.opportunity_field_verifications for select to authenticated using ((select public.is_staff()));
create policy "opportunity_changes: staff read" on public.opportunity_changes for select to authenticated using ((select public.is_staff()));

-- Reports: anyone can report a listed opportunity; staff read and resolve.
create policy "reports: anyone can file" on public.opportunity_reports for insert to anon, authenticated
  with check (
    status = 'open' and resolved_by is null and resolved_at is null
    and (reporter_id is null or reporter_id = (select auth.uid()))
    and public.opportunity_is_listed(opportunity_id));
create policy "reports: staff read" on public.opportunity_reports for select to authenticated using ((select public.is_staff()));
create policy "reports: staff update" on public.opportunity_reports for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- Ingestion: staff only.
do $$
declare t text;
begin
  foreach t in array array['sources', 'source_snapshots', 'extraction_candidates'] loop
    execute format('create policy "%1$s: staff all" on public.%1$I for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
  end loop;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Seed: regions, currencies, countries, sectors
-- ─────────────────────────────────────────────────────────────
insert into public.regions (code, name, parent_code) values
  ('global', 'Global (open worldwide)', null),
  ('africa', 'Africa', null),
  ('west_africa', 'West Africa', 'africa'),
  ('north_africa', 'North Africa', 'africa'),
  ('east_africa', 'East Africa', 'africa'),
  ('central_africa', 'Central Africa', 'africa'),
  ('southern_africa', 'Southern Africa', 'africa'),
  ('ecowas', 'ECOWAS member states', 'africa'),
  ('eac', 'East African Community', 'africa'),
  ('sadc', 'Southern African Development Community', 'africa');

insert into public.currencies (code, name) values
  ('GHS', 'Ghanaian cedi'), ('NGN', 'Nigerian naira'), ('XOF', 'West African CFA franc'), ('XAF', 'Central African CFA franc'),
  ('CVE', 'Cape Verdean escudo'), ('GMD', 'Gambian dalasi'), ('GNF', 'Guinean franc'), ('LRD', 'Liberian dollar'),
  ('MRU', 'Mauritanian ouguiya'), ('SLE', 'Sierra Leonean leone'), ('DZD', 'Algerian dinar'), ('EGP', 'Egyptian pound'),
  ('LYD', 'Libyan dinar'), ('MAD', 'Moroccan dirham'), ('TND', 'Tunisian dinar'), ('SDG', 'Sudanese pound'),
  ('BIF', 'Burundian franc'), ('KMF', 'Comorian franc'), ('DJF', 'Djiboutian franc'), ('ERN', 'Eritrean nakfa'),
  ('ETB', 'Ethiopian birr'), ('KES', 'Kenyan shilling'), ('MGA', 'Malagasy ariary'), ('MUR', 'Mauritian rupee'),
  ('RWF', 'Rwandan franc'), ('SCR', 'Seychellois rupee'), ('SOS', 'Somali shilling'), ('SSP', 'South Sudanese pound'),
  ('TZS', 'Tanzanian shilling'), ('UGX', 'Ugandan shilling'), ('AOA', 'Angolan kwanza'), ('CDF', 'Congolese franc'),
  ('STN', 'São Tomé and Príncipe dobra'), ('BWP', 'Botswana pula'), ('SZL', 'Swazi lilangeni'), ('LSL', 'Lesotho loti'),
  ('MWK', 'Malawian kwacha'), ('MZN', 'Mozambican metical'), ('NAD', 'Namibian dollar'), ('ZAR', 'South African rand'),
  ('ZMW', 'Zambian kwacha'), ('ZWG', 'Zimbabwe Gold'),
  ('USD', 'US dollar'), ('EUR', 'Euro'), ('GBP', 'Pound sterling'), ('CAD', 'Canadian dollar'), ('AED', 'UAE dirham');

-- All 54 African countries, plus a few common funder locations.
insert into public.countries (iso2, name, region_codes, currency, is_launch_market) values
  ('GH', 'Ghana', '{africa,west_africa,ecowas}', 'GHS', true),
  ('BJ', 'Benin', '{africa,west_africa,ecowas}', 'XOF', false),
  ('BF', 'Burkina Faso', '{africa,west_africa}', 'XOF', false),
  ('CV', 'Cabo Verde', '{africa,west_africa,ecowas}', 'CVE', false),
  ('CI', 'Côte d''Ivoire', '{africa,west_africa,ecowas}', 'XOF', false),
  ('GM', 'Gambia', '{africa,west_africa,ecowas}', 'GMD', false),
  ('GN', 'Guinea', '{africa,west_africa,ecowas}', 'GNF', false),
  ('GW', 'Guinea-Bissau', '{africa,west_africa,ecowas}', 'XOF', false),
  ('LR', 'Liberia', '{africa,west_africa,ecowas}', 'LRD', false),
  ('ML', 'Mali', '{africa,west_africa}', 'XOF', false),
  ('MR', 'Mauritania', '{africa,west_africa}', 'MRU', false),
  ('NE', 'Niger', '{africa,west_africa}', 'XOF', false),
  ('NG', 'Nigeria', '{africa,west_africa,ecowas}', 'NGN', false),
  ('SN', 'Senegal', '{africa,west_africa,ecowas}', 'XOF', false),
  ('SL', 'Sierra Leone', '{africa,west_africa,ecowas}', 'SLE', false),
  ('TG', 'Togo', '{africa,west_africa,ecowas}', 'XOF', false),
  ('DZ', 'Algeria', '{africa,north_africa}', 'DZD', false),
  ('EG', 'Egypt', '{africa,north_africa}', 'EGP', false),
  ('LY', 'Libya', '{africa,north_africa}', 'LYD', false),
  ('MA', 'Morocco', '{africa,north_africa}', 'MAD', false),
  ('TN', 'Tunisia', '{africa,north_africa}', 'TND', false),
  ('SD', 'Sudan', '{africa,north_africa}', 'SDG', false),
  ('BI', 'Burundi', '{africa,east_africa,eac}', 'BIF', false),
  ('KM', 'Comoros', '{africa,east_africa,sadc}', 'KMF', false),
  ('DJ', 'Djibouti', '{africa,east_africa}', 'DJF', false),
  ('ER', 'Eritrea', '{africa,east_africa}', 'ERN', false),
  ('ET', 'Ethiopia', '{africa,east_africa}', 'ETB', false),
  ('KE', 'Kenya', '{africa,east_africa,eac}', 'KES', false),
  ('MG', 'Madagascar', '{africa,east_africa,sadc}', 'MGA', false),
  ('MU', 'Mauritius', '{africa,east_africa,sadc}', 'MUR', false),
  ('RW', 'Rwanda', '{africa,east_africa,eac}', 'RWF', false),
  ('SC', 'Seychelles', '{africa,east_africa,sadc}', 'SCR', false),
  ('SO', 'Somalia', '{africa,east_africa,eac}', 'SOS', false),
  ('SS', 'South Sudan', '{africa,east_africa,eac}', 'SSP', false),
  ('TZ', 'Tanzania', '{africa,east_africa,eac,sadc}', 'TZS', false),
  ('UG', 'Uganda', '{africa,east_africa,eac}', 'UGX', false),
  ('AO', 'Angola', '{africa,central_africa,sadc}', 'AOA', false),
  ('CM', 'Cameroon', '{africa,central_africa}', 'XAF', false),
  ('CF', 'Central African Republic', '{africa,central_africa}', 'XAF', false),
  ('TD', 'Chad', '{africa,central_africa}', 'XAF', false),
  ('CG', 'Republic of the Congo', '{africa,central_africa}', 'XAF', false),
  ('CD', 'DR Congo', '{africa,central_africa,eac,sadc}', 'CDF', false),
  ('GQ', 'Equatorial Guinea', '{africa,central_africa}', 'XAF', false),
  ('GA', 'Gabon', '{africa,central_africa}', 'XAF', false),
  ('ST', 'São Tomé and Príncipe', '{africa,central_africa}', 'STN', false),
  ('BW', 'Botswana', '{africa,southern_africa,sadc}', 'BWP', false),
  ('SZ', 'Eswatini', '{africa,southern_africa,sadc}', 'SZL', false),
  ('LS', 'Lesotho', '{africa,southern_africa,sadc}', 'LSL', false),
  ('MW', 'Malawi', '{africa,southern_africa,sadc}', 'MWK', false),
  ('MZ', 'Mozambique', '{africa,southern_africa,sadc}', 'MZN', false),
  ('NA', 'Namibia', '{africa,southern_africa,sadc}', 'NAD', false),
  ('ZA', 'South Africa', '{africa,southern_africa,sadc}', 'ZAR', false),
  ('ZM', 'Zambia', '{africa,southern_africa,sadc}', 'ZMW', false),
  ('ZW', 'Zimbabwe', '{africa,southern_africa,sadc}', 'ZWG', false),
  ('US', 'United States', '{}', 'USD', false),
  ('GB', 'United Kingdom', '{}', 'GBP', false),
  ('FR', 'France', '{}', 'EUR', false),
  ('DE', 'Germany', '{}', 'EUR', false),
  ('NL', 'Netherlands', '{}', 'EUR', false),
  ('CA', 'Canada', '{}', 'CAD', false),
  ('AE', 'United Arab Emirates', '{}', 'AED', false);

insert into public.sectors (slug, name) values
  ('agritech', 'Agriculture and food systems'), ('fintech', 'Financial services'), ('healthtech', 'Health'),
  ('edtech', 'Education'), ('climate', 'Climate and environment'), ('energy', 'Energy'),
  ('ecommerce', 'E-commerce and retail'), ('logistics', 'Logistics and mobility'), ('ai-data', 'AI and data'),
  ('saas', 'Software and SaaS'), ('creative', 'Creative and media'), ('manufacturing', 'Manufacturing'),
  ('water-sanitation', 'Water and sanitation'), ('proptech', 'Property and construction'), ('insurtech', 'Insurance'),
  ('govtech', 'Government and civic tech'), ('tourism', 'Tourism and hospitality'), ('social-impact', 'Social impact'),
  ('deep-tech', 'Deep tech and hardware'), ('fashion', 'Fashion and textiles'), ('sector-agnostic', 'Any sector');

-- ─────────────────────────────────────────────────────────────
-- Daily status refresh (00:15 Africa/Accra = 00:15 UTC)
-- ─────────────────────────────────────────────────────────────
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('refresh-opportunity-statuses', '15 0 * * *', 'select public.refresh_opportunity_statuses()');
exception when others then
  raise notice 'pg_cron is not available (%). Schedule public.refresh_opportunity_statuses() another way.', sqlerrm;
end $$;
