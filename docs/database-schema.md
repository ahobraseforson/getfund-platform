# Database schema (proposed, PostgreSQL / Supabase): The Venture Network

- Revision 3, 25 Dec 2026, adds:
  - Separate verification, expiration and visibility statuses.
  - 6 required verification checks.
  - An AI usage ledger and period counters.
  - Configurable limits and fair-use caps.
  - A manual billing provider and app settings.
  - Removal of excluded features.
- Earlier revisions covered:
  - Human-verified opportunity data.
  - Paystack billing with Stripe later.
  - Free and Pro plans with extensible tiers.
  - Africa-first regions.
- Enum values marked **[O]** mirror the reference site's public API description, so they are proven in production. Everything else is **[P]**.
- Every table has `id uuid pk default gen_random_uuid()`, `created_at timestamptz` and `updated_at timestamptz` unless noted.

## 1. Enums

```sql
-- opportunities
create type opportunity_type as enum ('grant','accelerator','incubator','competition','fellowship','investor','loan','prize','program','other');
create type verification_status as enum ('unverified','partially_verified','verified','needs_reverification'); -- [D]
create type expiration_status as enum ('open','closing_soon','expired','unknown');          -- [D]
create type visibility_status as enum ('hidden','public');
create type verification_check as enum ('official_source','funding_amount','application_deadline',
  'eligibility_requirements','geographic_restrictions','application_url');              -- [D] 6 required checks
create type window_status   as enum ('open','rolling','upcoming','closed','unknown');      -- [O]
create type fee_status      as enum ('yes','no','unknown');                                 -- [O]
create type delivery_format as enum ('remote','in_person','hybrid','unknown');              -- [O]
create type apply_path_kind as enum ('form','account','email','offline','outreach','closed','unknown'); -- [O]
create type constraint_kind as enum ('country','region','stage','sector','entity_required','revenue_cap','company_age',
  'founder_identity','individual_only','team_size','prerequisite','other');                -- [O]+[P]
create type opportunity_flag as enum ('stale','source_changed','reported','broken_link','missing_amount','missing_deadline',
  'missing_eligibility','missing_apply_url','possibly_expired','duplicate_suspect');      -- AI + system flags
create type candidate_status as enum ('new','promoted','duplicate','rejected');
create type candidate_origin as enum ('source_crawl','web_discovery','manual','report');
create type startup_stage   as enum ('idea','pre_seed','seed','series_a','series_b_plus');
-- tracker / applications
create type tracker_stage   as enum ('saved','preparing','applied','interview','won','rejected','passed'); -- [O]
create type priority_level  as enum ('critical','high','medium','low');                     -- [O]
create type application_status as enum ('drafting','needs_input','ready','submitted','archived'); -- [O]
create type question_type   as enum ('short_text','long_text','single_choice','multi_choice','number','date','email','url','file','checkbox','other'); -- [O]
create type answer_status   as enum ('draft','approved');                                   -- [O]
-- brain (phase 2)
create type fact_category   as enum ('company','team','traction','market','product','funding','legal','impact','program_fit','contact','other'); -- [O]
create type fact_status     as enum ('confirmed','review','rejected');                      -- [O]
-- billing
create type billing_provider as enum ('paystack','stripe','manual');  -- manual = admin grant
create type billing_interval as enum ('month','year');
create type subscription_status as enum ('active','non_renewing','past_due','canceled','incomplete');
create type limit_kind as enum ('boolean','consumable','storage');
create type reset_period as enum ('none','calendar_month','billing_period');
create type ai_feature as enum ('website_analysis','funding_match','eligibility_explain','application_draft','extraction','discovery');
create type payment_status  as enum ('success','failed','pending','refunded');
-- people
create type user_role       as enum ('founder','editor','admin');
```

> **Plans are not an enum.** They are rows, so new tiers need no migration.

## 2. Tables

### 2.1 Reference data (region-ready)
- **regions**: `code` (pk, e.g. `africa`, `west_africa`, `ecowas`, `global`), `name`, `parent_code`.
- **countries**: `iso2` (pk), `name`, `region_codes text[]`, `currency`, `is_launch_market bool` (Ghana true).
- **currencies**: `code` (pk), `name`, `usd_rate numeric`, `rate_at timestamptz`.
- **sectors**: `slug` (pk), `name`, `parent_slug`.

### 2.2 Identity
- **profiles**:
  - `id` (pk, references `auth.users`), `full_name`, `avatar_url`.
  - `role user_role default 'founder'`, `country_iso2`, `locale default 'en'`, `timezone`, `marketing_opt_in`.
- **startups**:
  - Owner and basics: `owner_id`, `name`, `website`, `one_liner`, `idea_text`, `stage`.
  - Location: `country_iso2`, `city`, `founded_year`.
  - Company and team: `is_incorporated`, `registration_country`, `team_size`, `founder_count`, `founder_traits jsonb`.
    - `founder_traits` covers e.g. woman-led and youth-led. It is optional and only with consent, for programs that target them.
  - Classification: `sector_slugs text[]`, `needs text[]`, `revenue_band`.
  - Onboarding and matching: `onboarding_state jsonb`, `profile_version int`, `embedding vector(1024)`.
- **startup_members** (phase 2): `startup_id`, `user_id`, `role`, `invited_email`, `accepted_at`.
- **website_analyses**: `startup_id`, `url`, `status`, `extracted jsonb`, `confidence jsonb`, `model`, `tokens_in`, `tokens_out`, `error`.

### 2.3 Opportunity data: ingestion and verification
- **sources**: the registry of official places we collect from.
  - `name`, `url`, `kind ('org_site'|'gov_portal'|'accelerator'|'foundation'|'investor'|'dfi'|'other')`, `country_iso2`.
  - `crawl_frequency`, `last_crawled_at`, `last_content_hash`, `active bool`, `notes`.
- **source_snapshots**: `source_id`, `url`, `fetched_at`, `http_status`, `content_hash`, `storage_path` (raw text in Storage).
- **extraction_candidates**: AI output; never visible to founders.
  - `origin candidate_origin`, `source_id`, `snapshot_id`, `discovered_url`.
  - `extracted jsonb`. Each field holds `{value, quote, confidence}`.
  - `missing_fields text[]`, `possibly_expired bool`.
  - `model`, `status candidate_status`, `opportunity_id` (when promoted), `reviewed_by`.
- **organizations**: `name`, `website`, `logo_url`, `country_iso2`, `kind`.
- **opportunities**: the core listing.
  - Identity: `slug` (unique), `organization_id`, `type opportunity_type`, `title`, `summary`, `summary_is_ai bool`.
  - Links: `official_url`, `apply_url`.
  - Status (three independent fields):
    - `verification_status default 'unverified'` (trigger-computed).
    - `expiration_status default 'unknown'` (job- and trigger-computed).
    - `visibility default 'hidden'`, `published_at`, `archived_at`.
  - Window: `window_status`, `opens_at`, `deadline timestamptz`, `deadline_tz`, `is_rolling`.
  - Amounts: `amount_min`, `amount_max`, `currency`, `amount_usd_min`, `amount_usd_max`, `amount_note`, `amount_kind ('grant'|'equity_investment'|'loan'|'prize'|'in_kind'|'credits')`.
  - Cost to the founder: `equity_percent`, `equity_stated bool`, `fee fee_status`.
  - Delivery: `format`, `city`, `country_iso2`, `languages text[]`.
  - Eligibility: `eligible_country_iso2 text[]`, `eligible_region_codes text[]`, `stages startup_stage[]`, `sector_slugs text[]`.
  - Provenance: `apply_path`, `last_verified_at`, `last_verified_by`, `flags opportunity_flag[] default '{}'`.
  - Search and history: `embedding vector(1024)`, `search tsvector`, `featured_rank int`, `created_by`.
- **opportunity_sources**: `opportunity_id`, `url`, `is_primary bool`, `last_checked_at`, `content_hash`. These are the source URLs [D].
- **opportunity_cycles**: `opportunity_id`, `label`, `opens_at`, `deadline`.
- **eligibility_requirements**: `opportunity_id`, `kind constraint_kind`, `value jsonb`, `quote text` (verbatim from the source), `is_hard bool`, `verified bool`.
- **opportunity_field_verifications**: `opportunity_id`, `check verification_check`, `value_hash text`, `verified_by`, `verified_at`, `source_url`, `note`. Unique on `(opportunity_id, check)`.
  - `verification_status` is `verified` only when all 6 checks exist with hashes matching the current values.
  - With 1 to 5 checks it is `partially_verified`.
  - It becomes `needs_reverification` when it was verified but `last_verified_at` is more than 30 days old, or the source changed.
- **opportunity_changes**: `opportunity_id`, `field`, `old_value jsonb`, `new_value jsonb`, `changed_by`, `changed_at`, `reason`.
- **opportunity_reports**: `opportunity_id`, `reporter_id`, `message`, `status ('open'|'resolved'|'rejected')`, `resolved_by`, `resolved_at`.
- **form_templates** and **form_questions** (Pro AI assistant). The founder may also paste questions, stored on the application:
  - `form_templates`: `opportunity_id`, `version`, `source`, `checked_at`.
  - `form_questions`: `key`, `label`, `type`, `options`, `required`, `max_chars`, `max_words`, `canonical_key`.

### 2.4 Matching
- **funding_matches**:
  - `startup_id`, `opportunity_id`, `score smallint`, `reasons jsonb`, `risks jsonb`.
  - `eligible bool`, `failed_requirements jsonb`, `profile_version`, `computed_at`.
  - Unique on `(startup_id, opportunity_id)`.
- **saved_searches** (Pro): `startup_id`, `filters jsonb`, `notify bool`.

### 2.5 Tracking and applications
- **tracker_items**:
  - `startup_id`, `opportunity_id` (nullable for custom items), `title`.
  - `stage tracker_stage default 'saved'`, `priority`, `due_date`, `notes`, `position`.
  - "Saved opportunities" are tracker items at stage `saved`. The plan limit counts these.
- **deadlines**: `startup_id`, `tracker_item_id`, `due_at`, `reminder_offsets int[]`.
- **applications**: `startup_id`, `tracker_item_id`, `opportunity_id`, `template_id`, `status`, `language`, `submitted_at`.
- **application_answers**:
  - `application_id`, `question_id` (or `question_label` when pasted), `version`, `text`.
  - `status`, `source ('profile'|'brain'|'generated'|'founder')`, `fact_ids uuid[]`, `warnings text[]`, `ai_generated bool`.
- **startup_facts**: confirmed profile facts that drafts may use. `startup_id`, `category`, `key`, `value`, `source ('profile'|'website'|'founder')`, `quote`, `status fact_status`.
  - A lightweight version of the reference's "company brain". Document-backed facts come later.

### 2.6 Plans and entitlements (configurable in admin)
- **plans**: `code` (unique: `free`, `pro`), `name`, `description`, `is_public`, `is_default` (free), `sort`, `active`.
- **plan_features**: `plan_id`, `feature_key`, `kind limit_kind`, `enabled bool`, `limit_value int` (null means unlimited), `reset reset_period`, `updated_by`. Unique on `(plan_id, feature_key)`.

  | feature_key | kind | Free | Pro | reset |
  |-------------|------|------|-----|-------|
  | `ai_funding_matches` | consumable | 5 | null (fair-use) | Free: calendar_month · Pro: billing_period |
  | `saved_opportunities` | storage | 10 | 200 | none |
  | `ai_application_drafts` | consumable | 0 / disabled | 100 | billing_period |
  | `website_analyses` | consumable | 2 | 10 | period |
  | `discovery_advanced` | boolean | off | on | — |
  | `eligibility_advanced` | boolean | off | on | — |
  | `tracking_advanced` | boolean | off | on | — |
  | `deadline_reminders` | boolean | off | on | — |

- **fair_use_caps**: `plan_id`, `feature_key`, `window ('minute'|'hour'|'day')`, `max`. For example, Pro has 30 drafts an hour and 50 match refreshes a day.
- **plan_change_log**: `actor_id`, `plan_id`, `feature_key`, `old jsonb`, `new jsonb`, `at`. These are the admin audit records.

### 2.7 Usage metering (all AI usage per user and period)
- **ai_requests**: one row per Claude call.
  - Who and what: `user_id`, `startup_id`, `feature ai_feature`, `model`.
  - Cost: `input_tokens`, `output_tokens`, `cost_usd numeric(10,6)`.
  - Outcome: `latency_ms`, `status ('ok'|'error'|'refunded')`, `period_key`, `request_ref`.
- **usage_counters**: `startup_id`, `user_id`, `feature_key`, `period_start`, `period_end`, `used int`. Unique on `(startup_id, feature_key, period_start)`.
- **usage_adjustments**: `counter_id`, `delta`, `reason ('ai_error_refund'|'admin_grant'|'admin_reset')`, `actor_id`, `at`.
- **abuse_events**: `user_id`, `ip_hash`, `kind ('rate_limited'|'turnstile_failed'|'cap_reached_fast'|'disposable_email'|'spend_cap')`, `detail jsonb`, `at`.
- **Functions:**
  - `usage_consume(startup, user, key, n)` is atomic. It resolves the period, locks the counter and raises `LIMIT_REACHED`.
  - `usage_refund(counter, n, reason)`.
  - `saved_opportunity_insert(startup, opportunity)` takes a per-startup advisory lock and checks the storage limit.

### 2.8 Billing (payment processing, separate from entitlements)
- **plan_prices**:
  - `plan_id`, `provider billing_provider`, `interval`, `currency`, `amount_minor int`.
  - `provider_price_ref` (Paystack `PLN_…`, entered after merchant setup), `active bool`.
  - Seed rows:
    - GHS 99 a month, which is 9900 pesewas.
    - GHS 990 a year, which is 99000 pesewas.
  - USD rows are inactive. A check blocks activating them while `app_settings.billing.usd_enabled` is false.
- **billing_customers**: `user_id`, `provider`, `provider_customer_ref` (`CUS_…`), `email`.
- **subscriptions**: the state written by the billing module and read by entitlements.
  - Who and what: `startup_id`, `payer_user_id`, `plan_id`, `plan_price_id` (null for manual), `provider`, `status`.
  - Paystack refs: `provider_subscription_ref` (`SUB_…`), `provider_email_token` (encrypted with pgsodium or Vault).
  - Period: `current_period_start`, `current_period_end`, `cancel_at_period_end`, `grace_until`, `canceled_at`.
  - Manual grants: `granted_by` and `grant_reason`.
  - Partial unique on `startup_id` where status is `active`, `non_renewing` or `past_due`.
- **payments**:
  - `subscription_id`, `provider`, `provider_reference` (unique), `amount_minor`, `currency`.
  - `channel ('card'|'mobile_money'|'bank'|'other')`, `status`, `paid_at`, `failure_reason`, `raw jsonb`.
- **webhook_events**: `provider`, `event_key` (unique per provider), `type`, `received_at`, `processed_at`, `attempts`, `error`, `payload jsonb`.
- **billing_reconciliations**: `run_at`, `checked`, `drift_found`, `details jsonb`.

### 2.9 Configuration
- **app_settings**: `key` (pk), `value jsonb`, `updated_by`, `updated_at`. Holds the flags and thresholds listed in technical-architecture §14. It never holds secrets.

### 2.10 Notifications and platform
- **notifications**: `user_id`, `type`, `payload`, `channel`, `read_at`, `sent_at`.
- **notification_preferences**: `user_id`, `deadline_reminders`, `weekly_matches`, `product_updates`.
- **audit_logs**: `actor_id`, `action`, `entity`, `entity_id`, `diff jsonb`, `at`.

## 3. Relationship diagram

```mermaid
erDiagram
  profiles ||--o{ startups : owns
  startups ||--o{ website_analyses : analysed_by
  countries }o--o{ regions : belongs_to

  sources ||--o{ source_snapshots : fetched_as
  source_snapshots ||--o{ extraction_candidates : yields
  extraction_candidates }o--o| opportunities : promoted_to
  organizations ||--o{ opportunities : runs
  opportunities ||--o{ opportunity_sources : cites
  opportunities ||--o{ opportunity_cycles : has
  opportunities ||--o{ eligibility_requirements : requires
  opportunities ||--o{ opportunity_field_verifications : verified_by
  opportunities ||--o{ opportunity_changes : history
  opportunities ||--o{ opportunity_reports : reported
  opportunities ||--o{ form_templates : has
  form_templates ||--o{ form_questions : contains

  startups ||--o{ funding_matches : gets
  opportunities ||--o{ funding_matches : matched_in
  startups ||--o{ tracker_items : tracks
  opportunities ||--o{ tracker_items : saved_as
  tracker_items ||--o{ deadlines : has
  tracker_items ||--o| applications : prepared_as
  applications ||--o{ application_answers : has

  plans ||--o{ plan_features : grants
  plans ||--o{ plan_prices : priced_as
  profiles ||--o{ billing_customers : is
  startups ||--o| subscriptions : billed_by
  plans ||--o{ subscriptions : defines
  plan_prices ||--o{ subscriptions : charged_at
  subscriptions ||--o{ payments : records
  startups ||--o{ usage_counters : consumes
  profiles ||--o{ ai_requests : makes
  plans ||--o{ fair_use_caps : limits
  usage_counters ||--o{ usage_adjustments : adjusted_by
  profiles ||--o{ notifications : receives
```

## 4. Key constraints, indexes and functions

- `opportunities_public_requires_source`: a `BEFORE UPDATE` trigger rejects `visibility → 'public'` unless the `official_source` check is verified with a matching hash. A setting (B-05) can tighten this to require `verified`.
- `recompute_verification_status()` runs after any change to `opportunity_field_verifications` or to the relevant opportunity fields:
  - All 6 checks valid → `verified` (sets `last_verified_at`).
  - 1 to 5 → `partially_verified`.
  - 0 → `unverified`.
- A trigger on `opportunities` update:
  - Writes `opportunity_changes`.
  - Deletes `opportunity_field_verifications` for changed fields, so a changed value must be verified again.
- Daily `pg_cron` job `refresh_opportunity_status()`:
  - Sets `expiration_status`: `expired` when every cycle deadline is past, `closing_soon` when 14 days or less remain.
  - Moves `verified` to `needs_reverification` when `last_verified_at` is older than `app_settings.data.stale_after_days`.
  - Adds `possibly_expired` when AI saw "closed" text on the source.
- Indexes:
  - `opportunities`:
    - Partial B-tree on `(expiration_status, deadline) where visibility='public' and verification_status <> 'unverified'`.
    - GIN on `search`, trigram on `title`.
    - GIN on `eligible_country_iso2`, `eligible_region_codes`, `stages` and `sector_slugs`.
    - HNSW on `embedding`.
  - `funding_matches (startup_id, score desc)`.
  - `tracker_items (startup_id, stage, position)`.
  - `deadlines (due_at)`.
  - Unique `payments (provider, provider_reference)` and `webhook_events (provider, event_id)`.
  - Partial unique `subscriptions (startup_id) where status in ('active','non_renewing','past_due')`.
- `get_entitlements(startup_id)`, a SQL function, returns the merged plan features. It falls back to the default plan when there is no active subscription.

## 5. Row-level security

- **Founder data:** startups, matches, tracker, applications, answers, deadlines, usage counters, subscriptions and payments.
  - `ai_requests` and `abuse_events` are visible to admins only.
  - Access only when `is_startup_member(startup_id)`.
  - Billing tables are read-only to founders; only webhooks write them, with the service role.
- **Opportunities and their child tables:**
  - `select` for the `anon` and `authenticated` roles **only where `visibility = 'public' and verification_status <> 'unverified'`**. Expired listings are still readable on their page but excluded from lists and matches by query.
  - Editors and admins can read and write all rows.
- **Ingestion tables** (`sources`, `source_snapshots`, `extraction_candidates`, `opportunity_field_verifications`): editors and admins only. Founders never see AI candidates.
- **`opportunity_reports`:** anyone can insert, rate-limited at the API. Only editors and admins can read.
- **`plans`, `plan_features`, `plan_prices`, `fair_use_caps`:** public read where `is_public`; admin write, audited through `plan_change_log`.
- **`app_settings`:** admin only; the server reads it with the service role.
- **Storage:** `documents/{startup_id}/…` is restricted to members. `snapshots/…` is restricted to editors.

---

## 6. As built

### M3, 25 Dec 2026

Migration `supabase/migrations/20261225090000_identity_settings.sql`.

- **Tables:** `profiles`, `audit_logs` and `app_settings`.
- **Role functions:** `is_staff()`, `is_admin()`, and `set_user_role()`, which is admin-only and audited.
- **Column grants:** founders can edit only their name, avatar, country, locale, time zone and marketing opt-in.

### M4, 25 Dec 2026

Migration `supabase/migrations/20261225120000_opportunity_foundation.sql`.

**Built as designed (§1–§5):**
- Reference data: all 54 African countries, plus GB, US, FR, DE, NL, CA and AE.
  - Regions include ECOWAS, EAC and SADC.
  - Burkina Faso, Mali and Niger are not tagged ECOWAS since their 2025 withdrawal.
- 21 sectors and 47 currencies.
- `organizations`, `opportunities`, `opportunity_sources`, `opportunity_cycles`, `eligibility_requirements`, `opportunity_field_verifications`, `opportunity_changes` and `opportunity_reports`.
- The ingestion tables `sources`, `source_snapshots` and `extraction_candidates`.

**Differences from the design:**

| Design | Built | Why |
|---|---|---|
| `opportunity_field_verifications.check` | `check_kind` | `check` is a reserved word in SQL. |
| A changed value deletes its verification | The verification stays, but its `value_hash` no longer matches, so it stops counting | Keeps the audit trail. Re-verifying the old value restores it. |
| The publish gate as a trigger only | Trigger **plus** a computed `publish_ready` column | A public listing that loses a required check drops out of public view at once. Its visibility stays `public`, so staff can see it is waiting for a re-check; nothing is hidden silently. |
| (none) | `verified_checks verification_check[]` on `opportunities` | The app can show "Not confirmed" for each field without exposing the staff-only verification table. |
| `crawl_frequency` | `crawl_every_days int` | Simpler to edit in the admin screen. |
| `amount_kind` as a text check | `amount_kind` enum, with `mixed` and `unknown` added | Consistent with the other enums. |
| `embedding vector(1024)` | Deferred to M9 | The embedding model and its dimensions are chosen with matching. |
| `form_templates` and `form_questions` | Deferred to M12 | Only needed by the AI drafts feature. |

**Rules enforced in the database:**
- **Checks:** the `opportunities_compute` trigger computes `verification_status`, `verified_checks`, `publish_ready`, `expiration_status` and `last_verified_at`. Values written to those columns directly are overwritten.
  - All 6 checks valid → `verified`.
  - All 6 valid but the oldest is more than `data.stale_after_days` old, or the `source_changed` flag is set → `needs_reverification`.
  - 1 to 5 valid → `partially_verified`.
  - None → `unverified`.
- **Recording checks:** only through `verify_opportunity_check()` and `unverify_opportunity_check()`. Both are for staff only and write the change history.
- **Value hashes:**
  - Built from canonical values: timestamps as epoch seconds and arrays sorted.
  - The eligibility check includes the `eligibility_requirements` rows, so adding a requirement invalidates it.
- **Publish gate (B-05 default):** `official_source`, `application_deadline` and `application_url` must all be valid before a listing can be public. Archiving forces a listing to be hidden.
- **Expiration:** `compute_expiration_status()`.
  - A closed window or a past deadline → `expired`.
  - A deadline within `data.closing_soon_days` → `closing_soon`.
  - A future deadline, a rolling window or an open window → `open`.
  - Anything else → `unknown`.
- **Daily refresh:** `refresh_opportunity_statuses()`, scheduled with pg_cron at 00:15 Accra time when pg_cron is available. It cannot be called by app users.
- **Change history:** one `opportunity_changes` row per edited field, with system-maintained columns excluded. `updated_at` moves only on real edits.
- **Reports:** anyone can file a report, but only on a listed opportunity. Reporters can't set its status or report under someone else's identity.

### M5 part 2: AI page reading (`20261225150000_ai_extraction.sql`)

| Design (§2.7) | Built | Why |
|---|---|---|
| `ai_requests` with `startup_id` FK | `startup_id uuid` with no FK yet | `startups` arrives in M6. |
| `latency_ms`, `status`, `request_ref` | As designed, plus `cache_read_tokens` and `cache_write_tokens` | Prompt-cache usage is priced differently. |
| Direct inserts | Written only through `record_ai_request()` (security definer, `user_id` = caller) | A user can't log usage as someone else. |
| — | `ai_spend_today()` returns today's total (all users) and the caller's own | Caps hold even though callers can't read other users' rows. Refunded rows don't count. |
| — | `mark_source_changed(url, hash)`, staff only | Adds the `source_changed` flag (once) to unarchived listings whose `official_url` or `opportunity_sources.url` is that page, which moves them to `needs_reverification`. |
| — | `extraction_candidates.page_title`, `input_truncated`, `quotes_checked` | The review screen shows whether the page was cut and whether each AI quote was found word for word on the page. |

**Tests:** `packages/db` runs every migration in an in-process Postgres (PGlite) with a Supabase-like auth layer. It has 43 tests, including a check that every SQL enum matches `@tvn/shared`.
