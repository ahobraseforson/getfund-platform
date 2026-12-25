-- ═════════════════════════════════════════════════════════════
-- M5 part 2: AI page reading
--   * ai_requests: one row per Claude call, used for spend caps and cost reporting.
--   * ai_spend_today(): today's spend (UTC), for everyone and for the caller.
--   * record_ai_request(): the only way to write ai_requests (user_id is always the caller).
--   * mark_source_changed(): flags listings whose official page changed since it was last read.
--   * extraction_candidates: page title, whether the page text was cut, quote checks.
-- Run after 20261225120000_opportunity_foundation.sql.
-- ═════════════════════════════════════════════════════════════

create type public.ai_feature as enum ('website_analysis', 'funding_match', 'eligibility_explain', 'application_draft', 'extraction', 'discovery');

create table public.ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  startup_id uuid, -- references startups once that table exists (M6)
  feature public.ai_feature not null,
  model text not null,
  input_tokens int not null default 0 check (input_tokens >= 0),
  output_tokens int not null default 0 check (output_tokens >= 0),
  cache_read_tokens int not null default 0 check (cache_read_tokens >= 0),
  cache_write_tokens int not null default 0 check (cache_write_tokens >= 0),
  cost_usd numeric(10, 6) not null default 0 check (cost_usd >= 0),
  latency_ms int,
  status text not null default 'ok' check (status in ('ok', 'error', 'refunded')),
  request_ref text,
  created_at timestamptz not null default now()
);
create index ai_requests_created_idx on public.ai_requests (created_at desc);
create index ai_requests_user_idx on public.ai_requests (user_id, created_at desc);
comment on table public.ai_requests is 'One row per Claude call. Written only via record_ai_request().';

alter table public.ai_requests enable row level security;
create policy "ai_requests: read own" on public.ai_requests for select to authenticated using (user_id = (select auth.uid()));
create policy "ai_requests: staff read" on public.ai_requests for select to authenticated using ((select public.is_staff()));

create or replace function public.record_ai_request(
  p_feature public.ai_feature,
  p_model text,
  p_input_tokens int,
  p_output_tokens int,
  p_cache_read_tokens int,
  p_cache_write_tokens int,
  p_cost_usd numeric,
  p_latency_ms int,
  p_status text,
  p_request_ref text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare v_id bigint;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  insert into public.ai_requests (user_id, feature, model, input_tokens, output_tokens, cache_read_tokens,
                                  cache_write_tokens, cost_usd, latency_ms, status, request_ref)
  values (auth.uid(), p_feature, left(p_model, 100), greatest(coalesce(p_input_tokens, 0), 0),
          greatest(coalesce(p_output_tokens, 0), 0), greatest(coalesce(p_cache_read_tokens, 0), 0),
          greatest(coalesce(p_cache_write_tokens, 0), 0), greatest(coalesce(p_cost_usd, 0), 0),
          p_latency_ms, coalesce(p_status, 'ok'), left(p_request_ref, 200))
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.record_ai_request(public.ai_feature, text, int, int, int, int, numeric, int, text, text) from public, anon;
grant execute on function public.record_ai_request(public.ai_feature, text, int, int, int, int, numeric, int, text, text) to authenticated;

-- Today's spend in USD (UTC day). "total" covers every user, so caps hold even when callers can't read others' rows.
create or replace function public.ai_spend_today()
returns table (total numeric, mine numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(cost_usd), 0),
         coalesce(sum(cost_usd) filter (where user_id = auth.uid()), 0)
    from public.ai_requests
   where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
     and status <> 'refunded';
$$;
revoke execute on function public.ai_spend_today() from public, anon;
grant execute on function public.ai_spend_today() to authenticated;

-- A funder page changed: flag every listing that uses it, and remember the new hash.
-- Returns how many listings were flagged. Staff only.
create or replace function public.mark_source_changed(p_url text, p_hash text)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare v_count int;
begin
  if not public.is_staff() then
    raise exception 'Only editors and admins can do this' using errcode = '42501';
  end if;

  update public.opportunity_sources
     set content_hash = p_hash, last_checked_at = now()
   where url = p_url;

  update public.opportunities o
     set flags = array_append(o.flags, 'source_changed'::public.opportunity_flag)
   where not ('source_changed' = any (o.flags))
     and archived_at is null
     and (o.official_url = p_url
          or exists (select 1 from public.opportunity_sources s where s.opportunity_id = o.id and s.url = p_url));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.mark_source_changed(text, text) from public, anon;
grant execute on function public.mark_source_changed(text, text) to authenticated;

alter table public.extraction_candidates
  add column page_title text check (char_length(page_title) <= 300),
  add column input_truncated boolean not null default false,
  add column quotes_checked jsonb not null default '{}';
comment on column public.extraction_candidates.quotes_checked is 'Per field: true when the AI quote was found word for word in the page text.';
