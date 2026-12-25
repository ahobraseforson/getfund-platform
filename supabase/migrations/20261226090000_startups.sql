-- M8 part 1: founder startup profiles and confirmed facts.
-- One startup per account for now (teams come later). Owners manage their own; staff can read.

create type public.revenue_band as enum ('none', 'under_10k', '10k_100k', '100k_1m', 'over_1m');
create type public.fact_status as enum ('suggested', 'confirmed', 'rejected');

create table public.startups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,

  -- Basics
  name text check (char_length(name) between 1 and 120),
  website text check (website ~* '^https?://' and char_length(website) <= 300),
  one_liner text check (char_length(one_liner) <= 200),
  idea_text text check (char_length(idea_text) <= 2000),
  stage public.startup_stage,

  -- Location
  country_iso2 text references public.countries (iso2),
  city text check (char_length(city) <= 80),
  founded_year int check (founded_year between 1990 and 2100),

  -- Company and team
  is_incorporated boolean,
  registration_country text references public.countries (iso2),
  founder_count int check (founder_count between 1 and 20),
  team_size int check (team_size between 1 and 100000),
  -- Optional, only with the founder's consent, for programmes that target these groups.
  founder_traits text[] not null default '{}'
    check (founder_traits <@ array['woman_led', 'youth_led', 'student', 'diaspora']),

  -- Classification
  sector_slugs text[] not null default '{}' check (cardinality(sector_slugs) <= 5),
  needs text[] not null default '{}'
    check (needs <@ array['grant', 'investment', 'accelerator', 'competition', 'loan', 'fellowship', 'credits', 'mentorship']),
  revenue_band public.revenue_band,

  -- Onboarding and matching
  onboarding_state jsonb not null default '{}',
  onboarding_completed_at timestamptz,
  profile_version int not null default 1,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.startups is 'Founder startup profiles. One per owner for now.';
create unique index startups_one_per_owner on public.startups (owner_id);

create trigger startups_set_updated_at before update on public.startups
  for each row execute function public.set_updated_at();

-- Validate sector codes (arrays cannot have foreign keys) and bump profile_version
-- when a field used for matching changes, so matches can be recomputed.
create or replace function public.startups_compute()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_bad text[];
begin
  select array_agg(s) into v_bad from unnest(new.sector_slugs) s
   where not exists (select 1 from public.sectors x where x.slug = s);
  if v_bad is not null then
    raise exception 'Unknown sector: %', array_to_string(v_bad, ', ') using errcode = '23503';
  end if;

  if tg_op = 'UPDATE' then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'A startup cannot change owner' using errcode = '42501';
    end if;
    if (new.stage, new.country_iso2, new.is_incorporated, new.registration_country, new.founded_year,
        new.founder_count, new.team_size, new.founder_traits, new.sector_slugs, new.needs, new.revenue_band)
       is distinct from
       (old.stage, old.country_iso2, old.is_incorporated, old.registration_country, old.founded_year,
        old.founder_count, old.team_size, old.founder_traits, old.sector_slugs, old.needs, old.revenue_band) then
      new.profile_version := old.profile_version + 1;
    else
      new.profile_version := old.profile_version;
    end if;
  end if;
  return new;
end;
$$;

create trigger startups_compute before insert or update on public.startups
  for each row execute function public.startups_compute();

alter table public.startups enable row level security;
create policy "startups: owner read" on public.startups for select to authenticated using (owner_id = (select auth.uid()));
create policy "startups: staff read" on public.startups for select to authenticated using ((select public.is_staff()));
create policy "startups: owner insert" on public.startups for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "startups: owner update" on public.startups for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "startups: owner delete" on public.startups for delete to authenticated using (owner_id = (select auth.uid()));
revoke all on public.startups from anon;

-- Confirmed facts that drafts may use later (M12). Part 1 fills them from the founder's own answers.
create table public.startup_facts (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  category text not null check (category in ('basics', 'location', 'company', 'team', 'market', 'traction', 'other')),
  key text not null check (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  value text not null check (char_length(value) between 1 and 2000),
  source text not null default 'founder' check (source in ('profile', 'website', 'founder')),
  quote text check (char_length(quote) <= 2000),
  status public.fact_status not null default 'confirmed',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (startup_id, key)
);

create trigger startup_facts_set_updated_at before update on public.startup_facts
  for each row execute function public.set_updated_at();

alter table public.startup_facts enable row level security;
create policy "startup_facts: owner all" on public.startup_facts for all to authenticated
  using (exists (select 1 from public.startups s where s.id = startup_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.startups s where s.id = startup_id and s.owner_id = (select auth.uid())));
create policy "startup_facts: staff read" on public.startup_facts for select to authenticated using ((select public.is_staff()));
revoke all on public.startup_facts from anon;
