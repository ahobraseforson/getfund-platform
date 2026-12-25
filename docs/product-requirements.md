# Product requirements (PRD): MVP

- Revision 3, 25 Dec 2026. It includes the owner's decisions on plan limits, pricing, verification, Paystack and scope.
- Labels:
  - **[D]** decided by the product owner.
  - **[P]** proposed.
  - **[O]** observed on the reference site.
- Brand: **The Venture Network** (provisional). The latest brief says "FundBridge"; this is open decision B-01 in [PLANNING.md](../PLANNING.md). The brand name lives in config, so a rename is cheap.

## 1. Product summary

An Africa-first, global-ready platform for startup founders [D]. It lets them:
- Discover **verified** funding opportunities.
- See which ones they are eligible for.
- Track their applications and deadlines.
- Draft applications with AI.

The launch market is **Ghana**, billing in **GHS** [D]. The look is a premium fintech SaaS in deep navy, white and vibrant green [D].

## 2. Target users
- Founders in Ghana at idea, building or revenue stage. Other African countries follow.
- **Funding research admin:** the founder or a designated researcher who verifies opportunity data, with an initial capacity of 5 to 8 hours a week [D].

## 3. Value proposition and trust rules
"See the verified funding you are actually eligible for, never miss a deadline, and draft strong applications faster."
- Every opportunity shows its **source URL, verification status, last verified date and expiration status** [D].
- **Unverified information is clearly labelled.** AI-generated content is never shown as confirmed [D].
- No cut of funding and no paid ranking [P]. Founder data is not used to train AI [P].

## 4. MVP scope [D]

### 4.1 Core features (in scope)
1. Funding discovery (directory, search, filters).
2. AI startup onboarding (website or idea → profile).
3. Startup profile management.
4. AI-powered funding matching.
5. Eligibility matching.
6. Opportunity detail pages.
7. Saved opportunities.
8. Application tracking.
9. Deadline reminders.
10. AI application drafts.
11. Free and Pro subscriptions (Paystack, GHS).
12. Admin: data verification, plan limits, users and subscriptions. This supports the features above.

### 4.2 Permanently excluded from initial scope [D]
- Chrome autofill extension.
- Automatic application submission.
- Mentor directory.
- Pitch deck directory.
- Complex investor CRM.
- Subscription tiers beyond Free and Pro. The architecture still supports more tiers later, but none ship.

### 4.3 Later (not MVP, not excluded) [P]
- Stripe and USD pricing, once merchant eligibility is confirmed.
- More African countries and French.
- A document vault.
- A weekly new-opportunity digest.
- Teams.

## 5. Plans [D]

| | **Free** | **Pro** |
|---|---|---|
| Price | GHS 0 | **GHS 99 / month** or **GHS 990 / year** (≈ 2 months free) — proposed launch prices, adjustable |
| AI funding matches | **5 per calendar month**, resets monthly | Unlimited (fair-use caps, §7) |
| Saved opportunities | **Max 10** (storage limit, not monthly) | **Max 200** (storage limit) |
| Funding discovery | Basic: browse, keyword search, type + country filters | Advanced: all filters (amount, deadline window, stage, sector, equity-free, region), sort, saved searches |
| Eligibility matching | Basic: country/region + stage | Advanced: every requirement checked with "why / why not" and source quotes |
| Application tracking | Basic: list with stage + deadline | Advanced: board, calendar view, notes, priority, ICS feed |
| Deadline reminders | — | Email reminders (14 / 7 / 2 / 0 days, configurable) |
| AI application drafts | — | **100 per billing month**, resets each billing period |

**Definitions:**
- **One AI funding match** = one opportunity revealed to the user with an AI-computed fit score and reason. *Needs confirmation (B-02).*
- **One AI application draft** = one AI generation of an answer to one application question, including regenerations. *Needs confirmation (B-03).*
- **Free period** = calendar month in Africa/Accra time (UTC+0). **Pro period** = the subscription's billing period.
- **Downgrade from Pro to Free:**
  - Saved items above 10 stay **read-only**. The user can't add more until they are under the limit.
  - AI drafts already generated stay viewable. *(B-04)*

**All limits and prices are configurable in the admin dashboard [D].** Changes are audited and apply from the next check.

## 6. Opportunity data and verification [D]

### 6.1 AI responsibilities
- Discover potential opportunities from registered official sources and targeted web searches.
- Extract structured fields, identify deadlines and extract eligibility requirements, each with a verbatim quote.
- Flag missing information.
- Detect potentially expired opportunities.

### 6.2 Human verification must confirm
1. Official source: the URL belongs to the funding organisation or an official portal.
2. Funding amount, or "not stated".
3. Application deadline, or rolling.
4. Eligibility requirements.
5. Geographic restrictions.
6. Application URL.

### 6.3 Every opportunity has
- A source URL.
- A **verification status**: `unverified`, `partially_verified`, `verified` or `needs_reverification`.
- A **last verified date**.
- An **expiration status**: `open`, `closing_soon`, `expired` or `unknown`.

### 6.4 Display rules
- `verified` shows a "Verified <date>" badge.
- `partially_verified` and `needs_reverification` show an **"Unverified details — check the official source"** label. Each unconfirmed field reads "Not confirmed".
- `unverified` (AI-only) listings are **not shown to founders by default**. Whether to show them with a clear label is open decision B-05.
- AI match reasons and drafts are always labelled as AI-generated.
- Expired listings are removed from matches and the "open" lists. The page stays reachable, marked "Closed".

### 6.5 Capacity fit
At 5 to 8 hours a week and about 10 to 15 minutes per verification, that is roughly **25 to 45 opportunities a week**. The admin tools are designed around speed:
- A side-by-side view of the source and the extracted fields.
- One-click confirmation per field.
- A queue sorted by deadline urgency.

## 7. AI usage tracking and abuse protection [D + P]
- Every AI call is logged per user, startup and billing period: feature, model, tokens and cost.
- Plan quotas are enforced on the server before the AI call. The counter increments atomically.
- Fair-use caps also apply to Pro, configurable [P]:
  - 50 AI match refreshes a day.
  - 30 drafts an hour.
  - 10 website analyses a day.
- Abuse protection [P]:
  - Rate limits per user and IP.
  - Cloudflare Turnstile at signup and on anonymous website analysis.
  - Disposable-email blocking.
  - Input size limits.
  - At most one concurrent AI job per startup.
  - A cost circuit breaker: a global daily AI spend cap with an admin alert.
  - Anomaly flags on the admin dashboard.

## 8. Payments [D]
- **Paystack**, Ghana, **GHS only** at launch. Monthly and annual subscriptions.
- **Not assumed live.** Billing is off by a configuration switch until the merchant account is verified and recurring billing is enabled.
  - While it is off, the Pro upgrade shows "Pro is coming soon — join the waitlist".
  - Admins can grant Pro manually, for testing and pilot users.
- Supported once live:
  - Checkout, webhooks and subscription status sync.
  - Renewals, cancellations (at period end) and failed-payment handling (grace period, then downgrade).
  - A card update link.
- **USD is disabled** until merchant eligibility and settlement are confirmed. **Stripe** comes later as a second provider.
- **Payment processing is separate from entitlements** (see technical-architecture.md §10).

## 9. Functional requirements (MVP)

| ID | Requirement |
|----|-------------|
| FR-01 | Website-first or idea-first onboarding; AI fills profile; only missing questions asked; save & exit |
| FR-02 | Directory of opportunities visible to founders only when verification rules allow (§6.4) |
| FR-03 | Every opportunity shows source URL, verification status, last verified date, expiration status |
| FR-04 | Basic vs advanced discovery filters gated by entitlement |
| FR-05 | Eligibility evaluation (basic vs advanced) with reasons and source quotes |
| FR-06 | Free: 5 AI matches / calendar month; counter visible ("3 of 5 left, resets 1 Feb") |
| FR-07 | Save opportunities up to plan storage limit; clear message at limit with upgrade path |
| FR-08 | Tracking: Free list; Pro board/calendar/notes/priority/ICS |
| FR-09 | Pro: deadline reminder emails, configurable offsets |
| FR-10 | Pro: AI application drafts (100 / billing month) from confirmed profile facts; limits meter; approve/copy/export |
| FR-11 | Paystack checkout + webhooks + renew/cancel/fail handling; feature-flagged off until merchant ready |
| FR-12 | Admin: sources, AI discovery/extraction, verification queue, publish, flags (expired/stale/missing info), reports |
| FR-13 | Admin: edit plans, prices, limits, fair-use caps; audit log |
| FR-14 | AI usage ledger per user/startup/period; admin usage & cost view |
| FR-15 | Daily expiry detection; 30-day re-verification flag; source-change detection |

## 10. Non-functional requirements
- Fast on mid-range Android over 3G/4G: LCP under 2.5s, with static or ISR public pages.
- WCAG 2.2 AA.
- RLS on all user data.
- Paystack webhook signatures verified and idempotent.
- Ghana Data Protection Act 2012 (Act 843) compliance; GDPR and NDPR-ready.
- Expansion-ready: countries, regions, currencies and locales are data, not code.

## 11. Success metrics
- Activation: a profile completed and the first matches viewed within 10 minutes.
- Free-to-Pro conversion ≥ 3% in 30 days, once billing is live.
- Data quality:
  - 0 expired listings shown as open.
  - Under 2% of listings reported wrong.
  - At least 150 verified Ghana-relevant opportunities at launch.
