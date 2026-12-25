# GetFund-inspired platform: planning hub

> The file to open first. It links every planning doc, records decisions and tracks status.
> Brand: **The Venture Network** (provisional, pending domain and trademark checks; D-01).
> Africa-first (Ghana launch), global-ready.
> Reference site: https://getfund.space/en/ · Inspected: 25 Dec 2026

---

## 1. Docs index

| # | Doc | What it answers |
|---|-----|-----------------|
| 1 | [docs/website-audit.md](docs/website-audit.md) | What the reference site shows, section by section and page by page |
| 2 | [docs/design-system.md](docs/design-system.md) | Their observed tokens (colours, type, spacing, radii), plus our proposed system |
| 3 | [docs/product-requirements.md](docs/product-requirements.md) | Users, value proposition, scope, MVP vs later |
| 4 | [docs/user-flows.md](docs/user-flows.md) | Step-by-step journeys (onboarding, matching, applying, billing) |
| 5 | [docs/technical-architecture.md](docs/technical-architecture.md) | Stack, folder structure, components, API endpoint plan, AI, security |
| 6 | [docs/database-schema.md](docs/database-schema.md) | Tables, enums, relationships, ER diagram, RLS |
| 7 | [docs/feature-inventory.md](docs/feature-inventory.md) | Every module: frontend, backend, dependencies, observed vs proposed |
| 8 | [docs/development-roadmap.md](docs/development-roadmap.md) | Milestones, order, dependencies, risks |

## 2. Ground rules for every doc

- **Observed**: seen on the reference site's public pages or its public API description on 25 Dec 2026.
- **Inferred**: a reasonable reading of observed evidence, labelled as such.
- **Proposed**: our own design decision, not a claim about the reference site.
- **Unknown**: could not be inspected (behind login, or needs a real browser).
- We build an *inspired* product: our own brand, copy, illustrations and data. We do not copy their text, logos, photos or program database.

## 3. How the inspection was done (and its limits)

- Claude in Chrome tools were **not available** in the session, so the inspection was text-only:
  - The homepage was fetched and converted to text.
  - The raw HTML and CSS of 21 public pages were downloaded and parsed (design tokens, breakpoints, nav, footer).
  - The site's public machine-readable files were read: `/.well-known/ai-catalog.json`, `/api/v1/agent/openapi.json` and `/.well-known/mcp/server-card.json`.
- **Not verified:** hover effects, animations, real responsive rendering, screenshots, the sign-in page (rendered client-side, showed only "Loading"), the events list (loaded by JavaScript), and everything inside `/en/app/` (needs an account).
- **To close the gaps:** restart Claude Code with Chrome connected and re-run a visual pass. See open question Q-01.

## 4. Key findings in one screen

- **Product:** funding discovery and application autopilot for startup founders. You enter your website; the site reads it, asks what is missing one question at a time, ranks the programs that fit and drafts the application answers. A Chrome extension fills the program's own form, and the user presses Submit.
- **Catalog (observed counts):** 12,769 listings, of which 6,992 are open. They cover competitions, accelerators, incubators, grants, programs, investors, mentor programs, sample decks, 3,023 perks and 776 events.
- **Plans (observed):**
  - Starter: $5 a month.
  - Radar: $10 a month.
  - Autopilot: $20 a month.
  - Yearly billing gives 2 months free. Payments go through Paddle as merchant of record.
  - The best match in each category is free.
- **Stack clues (observed):** Next.js App Router (Turbopack chunks), served behind Cloudflare, Tailwind v4 variables with shadcn-style tokens, Geist, Jost and Overused Grotesk fonts, and a light/dark theme set by `data-theme`.
- **Languages (observed):** English and Turkish.

## 5. Decision log

| ID | Decision | Status | Notes |
|----|----------|--------|-------|
| D-01 | Brand | **Decided (provisional)** | **The Venture Network**; premium fintech look, deep navy + white + vibrant green. Domain/trademark check pending. (A pasted brief said "FundBridge"; your message said The Venture Network, which we use.) |
| D-02 | Stack: Next.js + TS + Tailwind + shadcn/ui + Supabase + Claude API + Vercel | Proposed | See technical-architecture.md |
| D-03 | Payments | **Decided** | **Paystack** at launch (GHS, card + mobile money) behind a `BillingProvider` interface; Stripe later |
| D-04 | Region | **Decided** | Africa-first, Ghana launch, global-ready (regions/countries data model, multi-currency) |
| D-05 | Opportunity data | **Decided** | Hybrid: AI extracts from official sources, admin verifies required fields before publish; source URLs, verified dates, deadlines, eligibility, status stored; expired/stale flagged; unverified AI output never shown as confirmed |
| D-06 | Plans | **Decided** | Free + Pro only. Free: 5 AI matches/calendar month, 10 saved (storage). Pro: 200 saved, 100 AI drafts/billing month, advanced discovery/eligibility/tracking, reminders. All limits admin-configurable |
| D-07 | Pro price | **Decided (proposed launch)** | GHS 99/month, GHS 990/year; GHS only; USD disabled until merchant eligibility confirmed |
| D-08 | Verification | **Decided** | Founder or funding research admin, 5–8 h/week; 6 human checks (official source, amount, deadline, eligibility, geography, apply URL); every listing has source URL, verification status, last verified date, expiration status; unverified clearly labelled |
| D-09 | Paystack | **Decided** | Initial provider; built config-gated (not assumed approved); webhooks, sync, renewals, cancellations, failed payments; Stripe later |
| D-10 | Excluded for good | **Decided** | Chrome autofill extension, auto-submission, mentor directory, pitch deck directory, complex investor CRM, tiers beyond Free/Pro |
| D-11 | Architecture | **Decided** | Modular features; configurable limits; AI usage tracked per user + period; verification lifecycle; billing separated from entitlements; multi-country ready |
| D-12 | Background jobs | Proposed | Inngest + Supabase pg_cron |
| D-14 | Tooling | **Decided (M1)** | npm workspaces instead of pnpm/Turborepo, because neither is installed. Supabase migrations are plain SQL applied to a hosted project, because no Docker or Supabase CLI is installed locally |
| D-13 | Visual inspection | **Decided** | Chrome pass on reference (M0) and our build vs reference (M13) |

## 6. Remaining business decisions (need your input)

> **Update 25 Dec 2026:** B-01 is decided: **The Venture Network**. For B-02 to B-13 the build follows the recommended option in each question below until you say otherwise.

- **B-01 Brand name:** ✅ decided. The name is **The Venture Network**.
- **B-02 What counts as one AI match** (Free allows 5 a month)? Two options:
  - (a) One opportunity revealed with its AI fit score. This is my recommendation.
  - (b) One matching run, which could reveal many opportunities.
- **B-03 What counts as one AI draft** (Pro allows 100 a month)? Two options:
  - (a) One generated answer to one question, with regenerations counted. This is my recommendation.
  - (b) One full application, all of its questions together.
- **B-04 Downgrade behaviour:** saved items over 10 become read-only and past drafts stay viewable. Do you agree?
- **B-05 Visibility of unverified listings:** should founders see listings with only some checks done, if they carry a clear "Unverified" label? Or should they stay hidden until all 6 checks pass?
  - Recommended: show them once the official source, deadline and apply URL are confirmed.
  - Your 5–8 hours a week caps full verification at about 25–45 listings a week.
- **B-06 Free reset date:** should the Free allowance reset on the 1st of each month (Accra time), as recommended, or on each user's signup anniversary?
- **B-07 Pro trial:** should there be one, for example 7 days without a card or a discount code? Or none at launch?
- **B-08 Tax:** is GHS 99 VAT-inclusive? Ghana's VAT and levies apply to digital services. Confirm with your accountant.
- **B-09 Refund policy:** for example, a pro-rata refund within 7 days for yearly plans, or no refunds with cancel at period end.
- **B-10 Legal entity:** which registered business will hold the Paystack account, own the privacy policy and handle data controller duties under Act 843?
- **B-11 Launch mode if Paystack isn't approved in time:** should we launch Free-only with a Pro waitlist and manual Pro grants for pilots? Or hold the launch?
- **B-12 Second market:** which country comes after Ghana (Nigeria, Kenya, Côte d'Ivoire…)? This sets currency and language priorities.
- **B-14 Sign-in methods:** the reference offers an email 6-digit code, password, Google and LinkedIn. Proposed for us: email code plus Google at launch; password and LinkedIn optional.
- **B-15 Session recording:** the reference records sessions, with consent. Proposed for us: no session recording at launch, only privacy-friendly analytics.
- **B-13 AI spend cap:** what daily AI budget should trip the circuit breaker? A proposal is USD 20 a day at launch.

## 7. Milestone tracker

| M | Milestone | Status |
|---|-----------|--------|
| — | Planning docs | ✅ Rev 3 approved 25 Dec 2026 |
| M0 | Visual reconnaissance | ✅ 25 Dec 2026, headless Chromium (Playwright): 32 screenshots plus computed styles; see website-audit.md §8. Card hover effects still unverified |
| M1 | Project setup | ✅ 25 Dec 2026: npm workspaces, Next.js 16.5, shared package, env validation, Supabase clients, proxy, module skeleton and boundary lint, Vitest, CI, security headers |
| M2 | Design system | ✅ 25 Dec 2026: tokens (light, dark, light-in-dark), fonts, contrast tests, shadcn components restyled, brand components, /dev/ui showcase; see design-system.md Part C |
| M3 | Auth, roles, app settings | ✅ 25 Dec 2026: email-code sign-in, profiles and roles with RLS, admin settings and users, audit log, /dev/setup. Tested end-to-end on the live Supabase project (sign-in, admin promotion, RLS checks as anonymous). Google sign-in and Turnstile are built but not yet configured (before launch). |
| M4 | Opportunity data foundation | ✅ 25 Dec 2026: six checks with value hashes, three statuses, publish gate, expiration, history, reports, RLS, Africa reference data. 37 DB tests in packages/db (PGlite); applied and spot-checked on live Supabase. See database-schema.md §6 |
| M5 | Admin data ops | 🟡 25 Dec 2026: part 1 done (manual entry, six-check verification, publish, requirements, history, sources, reports). Part 2 built: AI inbox (read a funder page with Claude Opus 5.6 → draft with exact quotes, quote check, confidence, duplicate check, create draft / reject), source "check for changes" (free, flags listings), spend caps, robots.txt and SSRF safety. Waiting on: running migration `20261225150000_ai_extraction.sql`, adding ANTHROPIC_API_KEY, a first live test. Not built: web discovery search (deferred) |
| M5b | Data seeding (ongoing) | ⬜ |
| M6 | Entitlements + usage | ⬜ |
| M7 | Public site + directory | ✅ Built: home, directory with type pages (/opportunities/type/…) and African country pages (/opportunities/country/…), detail pages, how it works, pricing, FAQ, about, 404, get-matched placeholder, draft legal pages, sitemap, robots, JSON-LD. Legal text waits for M14. |
| M8 | AI onboarding + profile | 🟡 part 1 (questions, profile, save) built; part 2 (AI reads website) waits on API key |
| M9 | Discovery + eligibility + AI matching | ⬜ |
| M10 | Saved opportunities + tracking + reminders | ⬜ |
| M11 | Billing (Paystack, config-gated) | ⬜ |
| M12 | AI application drafts (Pro) | ⬜ |
| M13 | Visual comparison & polish | ⬜ |
| M14 | Hardening & launch | ⬜ |

Details are in [docs/development-roadmap.md](docs/development-roadmap.md).

## 8. Changelog of this plan

- **25 Dec 2026:** First draft of all docs from the text-only inspection.
- **25 Dec 2026 (rev 2):** Applied your decisions:
  - Brand: The Venture Network. Region: Africa-first. Payments: Paystack. Plans: Free and Pro.
  - Opportunity data is human-verified. A Chrome comparison is planned.
  - Updated product-requirements, technical-architecture (§10–12 new), database-schema, development-roadmap, the design-system palette and the feature-inventory note.
- **25 Dec 2026 (rev 3):** Applied your decisions on limits, GHS pricing, verification, Paystack (config-gated) and excluded features.
  - Added the module map, entitlements and usage metering, AI abuse protection, a 3-status verification lifecycle and the remaining business decisions B-01 to B-13.
- **25 Dec 2026:** M1 project setup done. The brand is The Venture Network.
- **25 Dec 2026:** M0 visual pass done with headless Chromium, because the Chrome extension tools weren't available. Added B-14 (sign-in methods) and B-15 (session recording).
- **25 Dec 2026:** M2 design system done.
- **25 Dec 2026:** M3 code complete; first migration `supabase/migrations/20261225090000_identity_settings.sql`. End-to-end test pending Supabase connection.
- **25 Dec 2026:** M3 verified on Supabase. Migration applied, founder signed in and promoted to admin.
- **25 Dec 2026:** M4 migration and database test suite (`packages/db`, PGlite) added.
- **25 Dec 2026:** M4 applied to Supabase and verified (seed counts, visitor access refused).
- **25 Dec 2026:** M5 part 1 (manual data tools) built; AI extraction is next and waits on an Anthropic API key.
- **25 Dec 2026:** M5 part 2 (AI inbox, source change checks) built and tested without a key. AI switches on when ANTHROPIC_API_KEY is set. Web discovery search deferred.
- **25 Dec 2026 (M7):** Public site built in `apps/web/app/(site)/`. The home page shows only real counts from the database, with a "coming soon" state while the directory is empty. Pricing shows Pro as "Coming soon" while billing is off. `/start` is an honest placeholder until onboarding (M8). Terms and Privacy are placeholders until legal review. Admin publish actions refresh the public cache.
- **25 Dec 2026 (M7 part 2):** Added How it works, FAQ (with FAQPage JSON-LD), type and country directory pages (Africa only), branded 404, active nav state, curved feature carousel and animated footer wordmark.
- **26 Dec 2026 (M8 part 1):** Migration `20261226090000_startups.sql` adds `startups` (one per account, owner-only RLS, staff read, sector check, `profile_version` bump on matching fields, owner can't change) and `startup_facts`. `/start` asks one question at a time and skips what's answered (website prefilled from `?url=`, or idea-first). Keys 1–9 pick and Enter continues, with a live "Your profile" panel. Drafts stay in localStorage until sign-in; `/start/finish` saves after sign-in; `/app/profile` edits. Founder answers become confirmed `startup_facts`. Client components import `@/features/<module>/client`. Also published 27 researched listings labelled "AI-checked · not yet reviewed" (verified_by null); site copy no longer claims every listing is checked by a person.
