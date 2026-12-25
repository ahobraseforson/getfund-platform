# Feature inventory

> **Revised 25 Dec 2026.** The owner's decisions override the phases below where they conflict. See [product-requirements.md](product-requirements.md):
> - Plans are **Free and Pro** (§6). Module #13 uses Paystack, not three tiers.
> - **The AI application assistant (#16) moves into the MVP** as a Pro feature.
> - The admin dashboard (#14) becomes the **human-verified data pipeline**: source registry, AI extraction, per-field verification, publish gate, expiry and staleness flags. See technical-architecture.md §11.
> - Directory and matching are **Africa-first**, with Ghana featured, and global-ready through regions.
> - **Rev 3, permanently excluded:** #21 the Chrome extension, automatic submission, mentor programs, sample or pitch-deck directory, a complex investor CRM and tiers beyond Free and Pro.
>   - The MVP keeps #1–13, #16 (as AI application drafts) and the admin data operations.
>   - The other P2/P3 rows are not planned. The source of truth is [product-requirements.md §4](product-requirements.md).

Evidence column:
- **[O]** observed on the reference site, with where it was seen.
- **[P]** proposed enhancement.

Phase:
- **MVP**.
- **P2** (phase 2).
- **P3** (phase 3).

| # | Module | Evidence | Phase |
|---|--------|----------|-------|
| 1 | Public marketing website | [O] home, pricing, about, help, legal | MVP |
| 2 | Authentication | [O] `/signin` exists; method [U] | MVP |
| 3 | Founder onboarding | [O] `/start` website-first, 5 slots, idea path, first-steps | MVP |
| 4 | Startup profile management | [O] profile slots; [P] settings page | MVP |
| 5 | AI website analysis | [O] "We read your website" | MVP |
| 6 | Funding opportunity directory | [O] `/opportunities` categories, countries, detail pages | MVP |
| 7 | Search & filtering | [O] match filters: equity-free, remote, closing soon, multi-country, sort by deadline | MVP |
| 8 | AI recommendations / ranking | [O] ranked matches with reasons | MVP |
| 9 | Eligibility matching | [O] "whose rules you meet", constraints in API | MVP |
| 10 | Opportunity detail pages | [O] key facts, cycles, FAQ, verified date, history, report | MVP |
| 11 | Application tracking | [O] board, stages, priority, daily goal + streak | MVP (goal/streak P2) |
| 12 | Deadline calendar & reminders | [O] calendar, email reminders, calendar feed | MVP |
| 13 | Subscription management | [O] 3 tiers, monthly/yearly, free best match | MVP |
| 14 | Admin dashboard | [P] (implied by "verified by an editor") | MVP |
| 15 | Company brain | [O] Autopilot | P2 |
| 16 | AI application assistant (drafts) | [O] Autopilot | P2 |
| 17 | Document management | [O] API documents kinds | P2 |
| 18 | Weekly radar search + report | [O] Radar | P2 |
| 19 | Founder perks catalogue | [O] `/perks` | P2 |
| 20 | Team members | [O] Autopilot, up to 5, same email domain | P2 |
| 21 | Chrome autofill extension | [O] Autopilot | P3 |
| 22 | Gmail application results | [O] Radar | P3 |
| 23 | Pitch deck scorer | [O] `/deck-score`, free | P3 |
| 24 | Deck generator | [O] Autopilot | P3 |
| 25 | Events directory | [O] `/events` | P3 |
| 26 | Competitor scan/tracking | [O] Starter/Radar | P3 |
| 27 | AI visibility monitor | [O] Radar/Autopilot | P3 (or drop) |
| 28 | Agent API + MCP server | [O] public OpenAPI/MCP card | P3 |
| 29 | Partner/affiliate program | [O] `/partner-program` | P3 |
| 30 | Content: blog, guides, compare, funding stats | [O] | P2+ (SEO) |
| 31 | i18n (multi-language) | [O] EN/TR | P2 |

---

## Module detail (MVP and P2)

### 1. Public marketing website
- **Function:** convert visitors. The home page sections are hero with URL input, catalogue stats, how it works, pricing, FAQ, a "not sure where to start" block and blog teasers.
- **Frontend:**
  - Static pages.
  - Components: Hero (URL form), StatTiles, ProgramCard row, StepCards with an illustrative application mock, PlanCards with an interval toggle, FAQ accordion, StageChooser.
  - Mobile nav sheet, language switch and cookie consent.
- **Backend:** counts from a cached view (`program_counts_mv`), revalidated daily.
- **Dependencies:** design system, programs table (for the counts).

### 2. Authentication
- **Function:** sign up and sign in with an email magic link and Google. Redirects through `next`, as the reference does [O].
- **Frontend:** `/signin`, `/auth/callback`, and an auth-aware header.
- **Backend:** Supabase Auth. A `profiles` row is created by trigger. Middleware protects `/app` and `/admin`.
- **Dependencies:** Supabase project, email provider (Resend SMTP).

### 3. Founder onboarding
- **Function:**
  - Website-first or idea-first entry.
  - Asks only for missing fields.
  - Save and exit.
  - Live profile preview.
  - A keyboard-driven first-steps guide.
- **Frontend:** a QuestionCard state machine, ProfilePreview panel, progress ("x of 5 answered") and a local draft before auth.
- **Backend:**
  - `POST /api/onboarding/analyze` hands off to a job.
  - `startups.onboarding_state`.
  - Saving triggers a match computation.
- **Dependencies:** #5 website analysis, #2 auth.

### 4. Startup profile management
- **Function:** edit every profile field. Changes bump `profile_version` and trigger re-matching.
- **Frontend:** `/app/settings/profile` form with zod validation.
- **Backend:** a server action and a re-match job.
- **Dependencies:** #3.

### 5. AI website analysis
- **Function:** fetch the site and extract a structured profile with a confidence for each field.
- **Frontend:** a progress skeleton and fields that are editable, with low-confidence fields highlighted.
- **Backend:**
  - Safe fetcher: SSRF guard, robots check, readability extraction.
  - Claude tool-use with a zod schema.
  - Stored in `website_analyses`.
  - Rate-limited per IP and per user.
- **Dependencies:** Claude API, Upstash, Inngest.

### 6. Funding opportunity directory
- **Function:** public, SEO-indexed listings by category and country, with gated results beyond the first few.
- **Frontend:** category and country pages, ProgramRow, Breadcrumbs, country chips and LockedCard.
- **Backend:** `programs` with ISR, sitemaps and JSON-LD.
- **Dependencies:** programs data (#14 admin), design system.

### 7. Search and filtering
- **Function:**
  - Full-text search.
  - Filters: category, country (multi), stage, sector, equity-free, remote, fee-free, closing soon, amount range. Each filter shows a count.
  - Sort by fit or deadline.
- **Frontend:** FilterBar with URL-synced state (`nuqs`) and facet counts.
- **Backend:** a Postgres FTS plus trigram query, and a facet count RPC.
- **Dependencies:** #6.

### 8. AI funding recommendations
- **Function:** a ranked list with a score and plain-language reasons.
- **Frontend:** `/app/matches` grouped by category. Free users see the best match per category, and the top 3 in their strongest category [O].
- **Backend:** the hybrid pipeline (filters, vectors, Claude rerank) caches into `funding_matches`.
- **Dependencies:** #9, embeddings, Claude.

### 9. Eligibility matching
- **Function:** hard exclusion on constraints. Each failed constraint is shown with its quote from the source.
- **Frontend:** a "Why / Why not" panel on each match and on the program page.
- **Backend:** an `eligibility_criteria` evaluator (a pure TypeScript function, unit-tested) that runs in SQL where possible.
- **Dependencies:** structured program data.

### 10. Opportunity detail pages
- **Function:**
  - Key facts, cycles and an eligibility FAQ.
  - Source link, last verified date and change history.
  - Report wrong info.
  - Similar programs.
  - "See your fit".
- **Frontend:** KeyFacts, Timeline (cycles), ChangeHistory and ReportDialog.
- **Backend:** ISR, a report endpoint, and similar programs found by vector neighbours.
- **Dependencies:** #6 and #14.

### 11. Application tracking
- **Function:**
  - A Kanban board through stages saved → preparing → applied → interview → won, rejected or passed.
  - Priority, notes and custom items.
  - "Applied elsewhere".
- **Frontend:** a dnd-kit board with optimistic updates, a list view on mobile, and filters.
- **Backend:** `tracker_items` CRUD and position ordering.
- **Dependencies:** #2 and #8.

### 12. Deadline calendar and reminders
- **Function:** month and agenda calendar, reminders at 14, 7, 2 and 0 days, and an ICS feed.
- **Frontend:** `/app/calendar` and notification preferences.
- **Backend:** `deadlines`, a daily cron job that sends Resend emails, and `/api/calendar.ics?token=`.
- **Dependencies:** #11 and email.

### 13. Subscription management
- **Function:**
  - Plans: Free, Starter, Radar and Autopilot (to be confirmed, Q-04).
  - Monthly or yearly, with upgrade, downgrade and cancel.
  - Gating through entitlements.
- **Frontend:** a pricing page, an in-app plan sheet (`?unlock=`) and `/app/settings/billing`.
- **Backend:** a billing adapter (Paystack or Stripe), checkout and portal endpoints, webhooks, and `subscriptions` plus `payments`.
- **Dependencies:** D-03 decision.

### 14. Admin dashboard
- **Function:**
  - Program CRUD and AI extraction from a URL, with a diff to approve.
  - A verification queue (stale over 30 days).
  - Reports inbox and users and subscriptions view.
  - Job monitor and audit log.
- **Frontend:** `/admin/*`, role-gated, using data tables (TanStack Table).
- **Backend:** admin API, RLS role checks and `program_changes` history.
- **Dependencies:** #2 roles, Claude.

### 15. Company brain (P2)
- **Function:** facts from website, deck and answers, which the founder confirms. Conflict flags, a coverage meter and reusable answers in three lengths [O].
- **Frontend:** `/app/brain` with fact categories, confirm and reject controls, and a coverage bar.
- **Backend:** extraction jobs, plus `brain_facts` and `brain_answers`.
- **Dependencies:** #17 documents, Claude.

### 16. AI application assistant (P2)
- **Function:**
  - Per-application questions, drafted from confirmed facts only.
  - Gap prompts, a limit meter and approval per answer.
  - Copy or export.
- **Frontend:** `/app/applications/[id]` with AnswerEditor, a gaps sidebar and a progress bar.
- **Backend:** `applications`, `application_answers`, a drafting job, `form_templates` and question import (paste or URL).
- **Dependencies:** #15, Claude.

### 17. Document management (P2)
- **Function:** upload, label and attach decks, one-pagers, financials and registry documents.
- **Frontend:** `/app/documents` with a drag-and-drop upload.
- **Backend:** Supabase Storage with signed uploads, virus-scan hook (optional), and the `documents` table.
- **Dependencies:** #2.

### 18 to 20 (P2)
- **Radar:** a weekly job searches official sources for new programs that match the profile and sends an email digest.
- **Perks:** a catalogue with redeem guides and an "Ad" disclosure.
- **Team:** invite teammates by company-domain email to share one startup.

### 21. Chrome autofill extension (P3)
- **Function:** connect with a key, then "Fill this form". It maps form fields to approved answers and fills them. It never submits. It detects the confirmation page and saves proof [O].
- **Frontend:** an MV3 extension with a popup and side panel, a content script for field discovery, and a fill preview.
- **Backend:** `/api/ext/*`, scoped `api_tokens`, and an LLM that maps fields to questions.
- **Dependencies:** #16. Chrome Web Store review takes about 1 to 3 weeks.
