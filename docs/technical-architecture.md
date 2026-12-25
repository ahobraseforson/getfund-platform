# Technical architecture (proposed): The Venture Network

Revision 3, 25 Dec 2026. The owner's decisions:
- Africa-first and global-ready.
- Paystack first, Stripe later.
- Free and Pro plans, extensible.
- Human-verified opportunity data.
- Paystack in GHS, configurable after merchant approval.
- Limits configurable by an admin.
- AI usage tracked per user and period.
- Payments separated from entitlements.
- Modular features.

The key sections are:
- §3 Modules.
- §10 Billing.
- §11 Entitlements and usage.
- §12 Opportunity data pipeline.
- §13 Region readiness.
- §14 Feature flags and config.

This whole document is **[P]** proposed. The reference site's observed stack is noted only for context:
- Next.js App Router with Turbopack.
- Tailwind v4 with shadcn-style tokens.
- Served behind Cloudflare.
- Paddle for billing.

## 1. Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js 15+ (App Router), React, TypeScript (strict)** | SSG/ISR for SEO pages, RSC for app, one codebase |
| Styling/UI | **Tailwind CSS v4 + shadcn/ui + Radix**, `lucide-react` icons | Accessible primitives, token theming |
| Forms/validation | **react-hook-form + zod** (zod schemas shared client/server) | One source of truth for input shapes |
| Data fetching | RSC + server actions; **TanStack Query** for interactive client views (board, filters) | Cache + optimistic updates |
| DB | **Supabase Postgres** with **RLS**; `pg_trgm` + full-text search; **pgvector** for semantic matching | Search and embeddings without extra services |
| Auth | **Supabase Auth** (magic link + Google OAuth), `@supabase/ssr` cookies | Fits RLS (`auth.uid()`) |
| Storage | **Supabase Storage** (private buckets, signed URLs) | Decks, documents |
| AI | **Anthropic Claude API** (`@anthropic-ai/sdk`): structured output via tool use; prompt caching for system prompts | Site analysis, fact extraction, ranking reasons, drafting |
| Embeddings | Voyage AI (Anthropic-recommended) or OpenAI embeddings → pgvector | Candidate retrieval before Claude reranks |
| Background jobs | **Inngest** (or Trigger.dev) for multi-step jobs; **Supabase pg_cron** for simple schedules | Retries, fan-out (weekly refresh, reminders, drafts) |
| Email | **Resend + React Email** | Transactional + reminders |
| Payments | **Paystack** (launch, GHS; card + mobile money) behind a **`BillingProvider` interface**; Stripe added later as a second implementation | Decision D-03; see §10 |
| Currency/FX | Store original currency + `amount_usd` (daily rate from an FX API, cached) | Africa-first, global-ready sorting |
| Rate limiting | **Upstash Redis** (`@upstash/ratelimit`) | Protect AI + fetch endpoints |
| Observability | **Sentry** (errors), **PostHog** (product analytics, feature flags), Vercel Analytics | |
| Hosting | **Vercel** (app), Supabase (DB/Auth/Storage) | Brief preference |
| Testing | **Vitest** + Testing Library, **Playwright** e2e, **axe** a11y, Supabase local + pgTAP for RLS | |

## 2. Repository layout

We use a monorepo with pnpm and Turborepo, so the shared packages (db types, zod schemas, AI prompts, billing) stay separate from the app.

```
getfund-platform/
├─ apps/
│  ├─ web/                      # Next.js app
│  │  ├─ app/
│  │  │  ├─ [locale]/
│  │  │  │  ├─ (marketing)/     # /, pricing, about, help, legal/*, blog
│  │  │  │  ├─ (directory)/     # opportunities/[type]/[country], opportunities/[slug], perks, events
│  │  │  │  ├─ (onboarding)/start/…   # start, start/first-steps
│  │  │  │  ├─ (auth)/signin, auth/callback
│  │  │  │  └─ app/             # authenticated shell
│  │  │  │     ├─ matches/  tracker/  calendar/  brain/  applications/[id]/
│  │  │  │     ├─ documents/  perks/  settings/{profile,team,billing,notifications}
│  │  │  ├─ admin/              # role-gated: programs, reports, users, jobs
│  │  │  └─ api/                # route handlers (webhooks, cron, ics)
│  │  ├─ components/
│  │  │  ├─ ui/                 # shadcn primitives (generated)
│  │  │  ├─ marketing/          # Hero, StatTiles, StepCards, PlanCards, FAQ
│  │  │  ├─ directory/          # ProgramCard, KeyFacts, FilterBar, LockedCard
│  │  │  ├─ onboarding/         # QuestionCard, ProfilePreview, Progress
│  │  │  ├─ app/                # Sidebar, MatchList, TrackerBoard, DeadlineCalendar, AnswerEditor
│  │  │  └─ admin/
│  │  ├─ features/              # feature modules: server actions + queries + schemas
│  │  │  ├─ onboarding/ matching/ tracker/ applications/ brain/ billing/ programs/
│  │  ├─ lib/                   # supabase clients, ai client, email, ratelimit, env
│  │  └─ emails/                # React Email templates
├─ packages/
│  ├─ db/                       # supabase/migrations, seed, generated types
│  ├─ shared/                   # zod schemas, enums, constants
│  ├─ ai/                       # prompts, tool schemas, eval fixtures
│  └─ config/                   # eslint, tsconfig, tailwind preset
├─ docs/                        # these planning docs
└─ PLANNING.md
```

## 3. Component architecture

- **Server components by default.** Client components only for interactivity: forms, board, filters, calendar.
- **Feature modules** (`features/<name>/`) hold:
  - `schema.ts` with the zod definitions.
  - `queries.ts` for server-side reads.
  - `actions.ts` for server actions with auth and plan checks.
  - `components/` for feature UI.
- **Primitives:** `components/ui` holds shadcn only. Domain components compose primitives and never fetch data themselves; they receive props.
- **Plan gating:** every feature asks the **entitlements module** (§11). No feature reads `subscriptions` or knows about Paystack.

### 3.1 Feature modules and boundaries

| Module | Owns | Talks to (only via public interface) |
|--------|------|--------------------------------------|
| `identity` | auth, profiles, roles | — |
| `startups` | onboarding, profile, website analysis | `ai`, `usage` |
| `opportunities` | catalogue reads, search, filters, detail pages | `entitlements` (advanced filters) |
| `data-ops` (admin) | sources, discovery, extraction, verification, publish, flags | `ai`, `opportunities` |
| `matching` | eligibility evaluator, AI ranking, match records | `ai`, `entitlements`, `usage` |
| `tracker` | saved opportunities, stages, deadlines, reminders | `entitlements`, `notifications` |
| `applications` | questions, AI drafts, approve/export | `ai`, `entitlements`, `usage` |
| `entitlements` | plans, plan features/limits, effective plan, checks | reads `subscriptions` (state only) |
| `usage` | AI usage ledger, counters, periods, fair-use, abuse guards | `entitlements` |
| `billing` | payment providers (Paystack now), checkout, webhooks, payments, subscription state sync | writes `subscriptions`; emits events |
| `notifications` | email (Resend), in-app, reminder scheduling | — |
| `ai` | Claude client, prompts, zod tool schemas, cost accounting hook | `usage` (records every call) |
| `admin` | UI shell for data-ops, plans/limits, users, usage, audit | all modules' admin interfaces |

Rules:
- A module exposes `index.ts`, which holds its public functions and types. Deep imports across modules are blocked with ESLint `no-restricted-imports`.
- Cross-module side effects go through a small domain event bus, using Inngest events. An example is `subscription.changed` → entitlements cache bust → email.

- **Locked results** are rendered from the server with no data in them. A locked card contains no program info, so nothing leaks through the DOM.

## 4. Rendering strategy

| Route | Mode |
|-------|------|
| Marketing pages | Static (SSG) |
| Program, category, country pages | ISR (revalidate 24h + on-demand `revalidateTag` on edit) |
| Sitemaps | Generated daily, expired programs dropped |
| App pages | Dynamic, RSC + streaming |
| Admin | Dynamic, role-gated in middleware + RLS |

## 5. API plan

Server actions handle form mutations inside the app. Route handlers (`/api/...`) are used for webhooks, cron, ICS and the public read API.

### Public (no auth)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/opportunities` | Search/filter public listings (paginated, cached) |
| GET | `/api/opportunities/:slug` | Public program detail |
| POST | `/api/opportunities/:id/report` | Report wrong info (rate-limited, captcha) |
| POST | `/api/onboarding/analyze` | Analyse website → profile draft (rate-limited, SSRF-guarded) |

### Authenticated (founder)
| Method | Path | Purpose |
|--------|------|---------|
| GET/PATCH | `/api/startups/:id` | Startup profile |
| POST | `/api/startups/:id/matches/refresh` | Recompute matches (job) |
| GET | `/api/startups/:id/matches?category&country&equityFree&remote&closingSoon&sort` | Matches (plan-gated) |
| GET/POST | `/api/tracker` | List / add tracker items |
| PATCH/DELETE | `/api/tracker/:id` | Move stage, priority, notes |
| GET | `/api/calendar.ics?token=` | Personal deadline feed |
| POST | `/api/applications` | Create application from tracker item |
| GET | `/api/applications/:id` | Questions, answers, progress |
| POST | `/api/applications/:id/draft` | Queue AI drafting (job) |
| PATCH | `/api/applications/:id/answers/:questionId` | Edit/approve answer |
| POST | `/api/applications/:id/status` | ready / submitted / archived |
| GET | `/api/me/entitlements` | Plan, features, limits and current usage ("3 of 5 left") |
| POST | `/api/billing/checkout` | Initialize Paystack transaction for a plan (returns `authorization_url`) |
| GET | `/api/billing/callback?reference=` | Verify transaction after redirect, then show status |
| POST | `/api/billing/cancel` | Disable subscription at period end |
| POST | `/api/billing/manage-card` | Get Paystack "update card" link |
| GET | `/api/billing/invoices` | Payment history |

### Webhooks and system
| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/webhooks/paystack` | `x-paystack-signature` HMAC-SHA512 verified, idempotent (Stripe endpoint added in Phase 2) |
| POST | `/api/inngest` | Job runner endpoint |
| POST | `/api/cron/*` | Reminders, weekly refresh (secret-protected) |

### Admin
| Method | Path | Purpose |
|--------|------|---------|
| GET/POST | `/api/admin/sources` | Source registry (official sites, portals) |
| POST | `/api/admin/sources/:id/crawl` | Fetch + AI-extract candidates (job) |
| GET | `/api/admin/candidates` | Extraction candidates awaiting review |
| POST | `/api/admin/candidates/:id/promote` | Create/patch an opportunity draft from a candidate |
| GET/POST/PATCH | `/api/admin/opportunities[/:id]` | CRUD on drafts and published listings |
| POST | `/api/admin/opportunities/:id/verify` | Mark fields verified (per field) |
| POST | `/api/admin/opportunities/:id/publish` | Publish (blocked unless all required fields verified) |
| POST | `/api/admin/opportunities/:id/archive` | Archive |
| GET | `/api/admin/flags` | Expired / stale / source-changed queue |
| GET/PATCH | `/api/admin/reports` | Wrong-info reports |
| GET/PATCH | `/api/admin/plans` | Plans, prices, feature limits (audited) |
| GET/PATCH | `/api/admin/settings` | Feature flags & runtime config (§14) |
| GET | `/api/admin/usage` | AI usage & cost by user/feature/period, anomalies |
| POST | `/api/admin/subscriptions/:id/grant` | Manual Pro grant (pilot/testing) |
| GET | `/api/admin/billing/readiness` | Paystack setup checklist |
| GET | `/api/admin/users`, `/api/admin/subscriptions`, `/api/admin/jobs` | Ops views |

## 6. AI design (Claude)

| Task | Input | Output (zod-validated via tool use) | Model tier |
|------|-------|-------------------------------------|-----------|
| Website analysis | Cleaned text of homepage + about/pricing (≤ ~30k tokens) | `{name, oneLiner, problem, customer, sector[], stage?, country?, businessModel?, confidence per field}` | Sonnet-class |
| Program extraction (admin) | Official page text | Program fields + eligibility constraints with **verbatim quote** per fact | Sonnet-class |
| Match ranking + reason | Profile + top-N candidates (after hard filters + vector recall) | `[{programId, score 0-100, reasons[], risks[]}]` | Haiku-class for scale, Sonnet for top 20 |
| Brain fact extraction | Deck/website/answers | Facts with category, value, source, quote | Sonnet-class |
| Answer drafting | Question + limits + confirmed facts only | Answer text + used fact IDs + gap list | Sonnet/Opus-class |
| Deck scoring (Phase 3) | Deck PDF | Rubric scores + evidence | Sonnet-class |

- **Matching pipeline:**
  1. SQL hard filters: country, stage, sector, entity, revenue cap, window open.
  2. pgvector similarity, top about 200.
  3. Claude reranks and writes the reasons for the top about 50.
  4. Results are cached in `funding_matches`.
- **Grounding:** drafts may only use confirmed facts. Any number not in the facts is flagged, mirroring the reference's `unbacked_number` warning.
- **Cost controls:**
  - Prompt caching on system prompts.
  - Results cached per startup, keyed on a hash of the profile version.
  - Per-plan quotas in `usage_counters`.
- **Evals:** a fixture set in `packages/ai/evals` covers analysis accuracy, eligibility false positives and draft grounding. It runs in CI on prompt changes.

## 7. Security

- RLS on every table:
  - Founders access rows where `startup.owner_id = auth.uid()` or where they are a `startup_member`.
  - Admin access goes through a `role` claim.
- Service-role key is server-only. Env variables are validated with zod at boot.
- **SSRF guard** for website fetching:
  - Resolve DNS and block private, loopback and link-local ranges.
  - HTTP(S) only, 5s timeout, 2MB cap, at most 3 redirects, all re-checked.
- Webhooks: verify signatures and store event IDs for idempotency.
- Storage: private buckets with short-lived signed URLs; file types limited to PDF, PNG and JPEG and size-capped.
- Rate limits on analyze, report, drafting and auth endpoints.
- Security headers (CSP with nonces, XFO DENY, nosniff), matching what the reference sends.
- Audit log for admin edits and billing changes.

## 8. Performance and scalability

- Static or ISR for the SEO surface, which carries most of the traffic.
- Postgres indexes:
  - GIN on full-text search and trigram.
  - B-tree on `(category, status, deadline)`.
  - HNSW on embeddings.
- Background jobs for anything slower than about 2s: analysis, matching and drafting. The UI subscribes through polling or Supabase Realtime.
- Images through `next/image` in AVIF or WebP, as the reference uses AVIF [O].

## 9. Environments and CI/CD

- Environments:
  - `local`: Supabase CLI.
  - `preview`: Vercel preview with a Supabase branch.
  - `production`.
- GitHub Actions run typecheck, lint, unit tests, RLS tests, Playwright smoke tests, axe and AI evals (only on prompt changes).
- Migrations through the Supabase CLI. Database types are generated into `packages/db`.


## 10. Billing (payment processing): Paystack first

### 10.1 Separation of concerns
```
Paystack ──webhook──▶ billing module ──(writes)──▶ subscriptions (state)
                                      └─(emits)──▶ event: subscription.changed
entitlements module ◀──(reads state)── subscriptions
features ──ask──▶ entitlements.can(...) / usage.consume(...)
```
- **The billing module** knows providers, payments and webhooks. It produces **subscription state** only: `plan_id`, status and period dates.
- **The entitlements module** knows plans, features and limits, and computes what a startup may do. It never calls Paystack.
- Admins can grant Pro manually through a `subscriptions` row with `provider = 'manual'`. This covers pilots and gives a way to test entitlements before Paystack is live.

### 10.2 Provider interface
```ts
interface BillingProvider {
  id: 'paystack' | 'stripe';
  isConfigured(): boolean;                         // keys present + flag on
  createCheckout(i: { email: string; planPriceRef: string; startupId: string; callbackUrl: string }): Promise<{ url: string; reference: string }>;
  verifyCheckout(reference: string): Promise<CheckoutResult>;
  cancelAtPeriodEnd(sub: { ref: string; token?: string }): Promise<void>;
  getManageLink(subRef: string): Promise<string | null>;
  parseWebhook(rawBody: string, headers: Headers): Promise<NormalizedBillingEvent>; // verifies signature
}
```
- Normalised events:
  - `payment.succeeded` and `payment.failed`.
  - `subscription.activated`, `subscription.renewed`, `subscription.non_renewing` and `subscription.canceled`.
  - `invoice.upcoming`.
- `plan_prices` holds one row per (plan, provider, interval, currency), with `active` and `provider_price_ref`. **GHS rows only** at launch. USD rows exist but are inactive, and admins cannot activate them while the `billing.usd_enabled` flag is off.

### 10.3 Paystack, configurable after merchant approval
- **Config, not code:**
  - Keys: `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY`, in test and live modes.
  - Flags (§14): `billing.enabled`, `billing.paystack.mode = test|live`, `billing.usd_enabled = false`.
  - Paystack plan codes are entered in admin (`plan_prices.provider_price_ref`) after you create the plans in the Paystack dashboard.
- **When billing is off:** upgrade CTAs show "Pro coming soon — join the waitlist" and the webhook route returns 503. Nothing else changes.
- **Setup checklist** (admin page "Billing readiness"):
  - Keys present.
  - Webhook URL registered.
  - Test webhook received.
  - GHS monthly and yearly plan codes set.
  - Test-mode end-to-end passed.
- **Flow:**
  1. `POST /transaction/initialize` with `email`, `amount`, `plan` (plan code), `callback_url` and `metadata {startup_id, plan_price_id}`. Then redirect.
  2. The callback calls `GET /transaction/verify/:reference` for display only. **Access changes only from webhooks.**
  3. Webhook `/api/webhooks/paystack`:
     - Verify the HMAC-SHA512 `x-paystack-signature` on the raw body.
     - Insert `webhook_events` (unique on provider and event key) and return 200 quickly.
     - Process in an Inngest job.
     - Events: `charge.success`, `subscription.create`, `subscription.not_renew`, `subscription.disable`, `invoice.create`, `invoice.update`, `invoice.payment_failed`.
  4. **Renewal:** `charge.success` on the subscription extends `current_period_end`, and a new usage period starts for Pro drafts.
  5. **Cancellation:** `POST /subscription/disable` with `{code, token}` makes the subscription `non_renewing`. Access lasts to the period end, then becomes `canceled` and the startup is on Free.
  6. **Failed payment:** `invoice.payment_failed` sets `past_due` with `grace_until = +3 days` (configurable) and emails the user with the card-update link (`/subscription/:code/manage/link`). Once grace expires, the account downgrades to Free.
  7. **Reconciliation:** a nightly job lists active Paystack subscriptions, fixes any drift and logs it.
- **Mobile money:** Paystack auto-renewal relies on card authorisation. For non-card payers we support **manual renewal**: a "Renew Pro" one-off charge for one period, which extends the period. Confirm with Paystack after approval.
- **Stripe later:** add `StripeProvider` and `plan_prices` rows. Checkout picks the provider by currency or country. No changes to entitlements or features.

## 11. Entitlements and usage

### 11.1 Entitlements
- `getEntitlements(startupId)` does the following:
  1. Finds the effective plan. That is the active, non-renewing or in-grace `past_due` subscription; otherwise the default plan (Free).
  2. Loads `plan_features` and returns `{ planCode, features: Set<string>, limits: Record<key, {limit, period}> }`.
- The result is cached for each request and per startup for 60s in Redis. The cache is busted on `subscription.changed` and on admin edits.
- API: `can(ent, 'ai_application_drafts')`, `limitOf(ent, 'saved_opportunities')`.

### 11.2 Limit types (configurable in admin)

| key | Free | Pro | type | reset |
|-----|------|-----|------|-------|
| `ai_funding_matches` | 5 | unlimited* | consumable | calendar month (Africa/Accra) for Free; billing period for Pro |
| `saved_opportunities` | 10 | 200 | storage (count of current rows) | never |
| `ai_application_drafts` | 0 (off) | 100 | consumable | billing period |
| `website_analyses` | 2 | 10 | consumable | period |
| `discovery_advanced`, `eligibility_advanced`, `tracking_advanced`, `deadline_reminders` | off | on | boolean | — |

\* Pro is subject to fair-use caps (11.4).

### 11.3 Usage metering (all AI usage tracked per user and period)
- **`ai_requests`** is a ledger with one row per Claude call: user, startup, feature, model, input and output tokens, cost in USD, latency, status and period key.
- **`usage_counters`** holds `(startup_id, user_id, feature_key, period_start, period_end, used)`.
- `usage.consume(startupId, userId, key, n=1)` runs one Postgres function in a single transaction:
  - It resolves the current period: a calendar month for Free, or `current_period_start`/`end` for Pro.
  - It upserts the counter row and locks it with `FOR UPDATE`.
  - If `used + n > limit`, it raises `LIMIT_REACHED`, which the UI shows as an upgrade or wait message.
  - Otherwise it increments the counter.
- **Order:** consume first, call the AI second. **On AI failure, refund** (decrement) with a reason, so users aren't charged for errors.
- Storage limits are counted live: `count(*) from tracker_items where stage='saved'`. Insertion runs inside a function with an advisory lock per startup, to prevent races.
- **Resets are lazy.** A new period simply gets a new counter row, so no reset job is needed. A nightly job archives old periods.
- **Plan changes mid-period:**
  - Upgrade: the Pro period starts at payment and a fresh counter applies.
  - Downgrade: the Free calendar-month counter applies.
  - Saved items over the limit stay read-only.

### 11.4 Fair-use caps and AI abuse protection
- **Rate limits (Upstash):**
  - Per user: 10 AI requests a minute.
  - Per IP: 30 requests a minute on public endpoints.
  - Website analysis: 10 a day per user and 3 a day per IP when anonymous.
- **Pro fair-use caps** (configurable): 50 match refreshes a day and 30 drafts an hour.
- **Signup protection:**
  - Cloudflare Turnstile on signup and anonymous analysis.
  - A disposable-email domain blocklist.
  - One free startup per verified email.
- **Input guards:**
  - Maximum prompt input size.
  - Strip and limit fetched web content.
  - Treat fetched pages as untrusted data in prompts, as a prompt-injection defence.
- **Concurrency:** one running AI job per startup per feature, with an Inngest concurrency key.
- **Cost circuit breaker:** global daily spend and per-user daily spend thresholds. When exceeded, the system pauses the affected AI features and alerts the admin.
- **Admin usage dashboard:** top users by cost, anomaly flags (for example quota reached within 1 hour of signup), and manual suspension.

## 12. Opportunity data pipeline (AI-assisted, human-verified)

```mermaid
flowchart LR
  SR[Source registry<br/>funders, gov portals, accelerators,<br/>foundations, investors] --> FE[Fetch + snapshot<br/>SSRF-safe, hash]
  WS[AI discovery<br/>targeted web search per country/type] --> CAND
  FE -->|new/changed| EX[AI extraction<br/>fields + quotes + confidence<br/>missing-info flags<br/>expiry guess]
  EX --> CAND[Candidates<br/>verification_status = unverified]
  CAND -->|admin promotes / dedupes| OPP[Opportunity record]
  OPP --> VQ[Verification queue<br/>sorted by deadline urgency]
  VQ -->|confirm 6 required fields| VER[verified]
  VQ -->|some confirmed| PV[partially_verified]
  VER -->|30 days / source changed| RV[needs_reverification]
  OPP -->|daily| EXP{deadline passed?} -->|yes| EXPD[expiration_status = expired]
```

**AI does:**
- Discovery: registry crawl plus targeted searches.
- Extraction of fields, with a verbatim quote and a confidence per field.
- Deadline detection, including multiple cycles.
- Eligibility extraction into structured requirements.
- **Missing-info flags**, such as `missing_amount` or `missing_deadline`.
- **Expiry detection**, from past deadlines or "applications closed" text on the source.

**A human confirms** these 6 required checks, each stored in `opportunity_field_verifications` with the verifier, time and a value hash:
1. `official_source`: the source URL belongs to the funder or an official portal.
2. `funding_amount`.
3. `application_deadline`.
4. `eligibility_requirements`.
5. `geographic_restrictions`.
6. `application_url`.

**Statuses, which are separate fields:**
- `verification_status`: `unverified`, `partially_verified`, `verified` or `needs_reverification`. It is **computed by a trigger** from the verification rows.
  - It is `verified` only when all 6 rows exist with hashes matching the current values.
  - Editing a verified field invalidates its row.
- `expiration_status`: `open`, `closing_soon` (14 days or less), `expired` or `unknown`. Computed daily and on edit.
- `visibility`: `hidden` or `public`. Admins set it. A database rule: public requires at least `official_source` to be verified.
- `last_verified_at`: the time all 6 checks were last confirmed.

**Founder visibility (RLS):** `visibility = 'public'` and `verification_status in ('verified','partially_verified','needs_reverification')`. `unverified` is never shown (B-05). Labels follow PRD §6.4.

**Throughput design for 5 to 8 hours a week:**
- A split view with the source page or snapshot on the left and the extracted fields on the right, with highlighted quotes.
- Keyboard shortcuts to confirm each field.
- The queue is prioritised by deadline proximity, Ghana relevance and founder saves.
- Batch re-verification for listings whose source has not changed.

## 13. Region readiness
- **Data:**
  - `countries` (ISO-3166 with currency and region codes) and `regions` (`west_africa`, `ecowas`, `africa`, `global`…).
  - `countries.is_active_market` controls which countries are featured and available for billing.
- Eligibility stores countries and regions. The matcher expands regions to countries.
- Amounts are stored in their original currency, plus a USD equivalent for sorting. FX rates are refreshed daily.
- Billing currency per market comes from `plan_prices` (GHS now).
- Adding Nigeria later means:
  - Activate the country.
  - Add NGN price rows.
  - Seed opportunities.
  - No code change.
- Locales: `/[locale]/` routing; English now and French later.

## 14. Feature flags and runtime config
- The **`app_settings`** table, admin-editable and audited, combined with environment secrets:
  - `billing.enabled`, `billing.paystack.mode`, `billing.usd_enabled`, `billing.grace_days`.
  - `ai.daily_spend_cap_usd`, `ai.per_user_daily_cap_usd`, `ai.model.<feature>`.
  - `data.stale_after_days` (30) and `data.closing_soon_days` (14).
  - `signup.turnstile_enabled`.
- Secrets (API keys) stay in Vercel environment variables. Settings never contain secrets.
