# Development roadmap (proposed): The Venture Network MVP

- Revision 3, 25 Dec 2026. Covers Free and Pro limits, GHS pricing, the verification lifecycle, Paystack set up after approval, and the excluded features.
- Durations assume one full-stack developer working with Claude Code. They are estimates.

## Milestones

| M | Milestone | Key outputs | Depends on | Est. |
|---|-----------|-------------|------------|------|
| M0 | Visual reconnaissance (Chrome) | `claude --chrome`; reference screenshots at 1440 / 1024 / 768 / 390 px (home, start, directory, detail, pricing); hover/motion notes; website-audit.md updated | — | 1 d |
| M1 | Project setup | Monorepo, Next.js + TS strict, Tailwind v4, shadcn/ui, module boundaries (ESLint), Supabase local + migrations, env validation, CI, Vercel preview, Sentry, Inngest, Upstash | B-01 brand (can start with placeholder) | 2–3 d |
| M2 | Design system | Navy/white/green tokens (light+dark), fonts, core components, `/dev/ui`, contrast tests | M1 | 4–5 d |
| M3 | Auth, roles, app settings | Supabase Auth (magic link + Google), profiles, roles (founder/editor/admin), Turnstile, disposable-email block, `app_settings` + admin flags page | M1 | 3 d |
| M4 | Opportunity data foundation | Schema: opportunities, sources, candidates, 6-check verifications, 3 status fields, regions/countries; triggers (verification recompute, public gate, change history); daily status job; RLS + tests | M1 | 4–5 d |
| M5 | Admin data ops | Source registry; fetch + snapshot; AI extraction (quotes, confidence, missing-info, possibly-expired); AI discovery search; candidate review/dedupe/promote; split-view verification queue with shortcuts; flags queue; reports inbox | M3, M4 | 8–10 d |
| M5b | **Data seeding (ongoing, 5–8 h/week)** | Target ≥150 public opportunities with ≥ `partially_verified` (official source + deadline + URL) and as many fully `verified` as capacity allows; Ghana first | M5 | ongoing |
| M6 | Entitlements + usage | `plans`, `plan_features`, `fair_use_caps`, `usage_counters`, `ai_requests`, `usage_consume/refund`, storage-limit insert fn, `getEntitlements`, `<Gate>`, `<UsageMeter>`, admin plans/limits editor (audited), AI cost circuit breaker; seed Free + Pro | M3 | 5–6 d |
| M7 | Public site + directory | Home, how it works, pricing (GHS 99 / 990, "coming soon" state when billing off), FAQ, legal; type/country pages, detail pages with source URL + verification badge/labels + expiration status + report form; sitemap, JSON-LD | M2, M4 | 7–8 d |
| M8 | AI onboarding + profile | `/start` flow, website analysis (metered), idea path, save & exit, profile settings, confirmed `startup_facts` | M6, M7 | 6–7 d |
| M9 | Discovery + eligibility + AI matching | Basic vs advanced filters; eligibility evaluator (basic/advanced with quotes); embeddings + Claude rerank; Free 5/month meter; Pro fair-use | M8, M5b | 8–10 d |
| M10 | Saved opportunities + tracking + reminders | Storage-limited saves (10 / 200), read-only over limit after downgrade; Free list; Pro board/calendar/notes/priority/ICS; Pro reminder emails | M9 | 6–7 d |
| M11 | Billing (Paystack, config-gated) | `BillingProvider` + Paystack impl; checkout/verify; webhooks (signature, idempotency, async); renewals, cancel, failed payment → grace → downgrade; card-update link; manual renew; nightly reconciliation; manual Pro grants; "Billing readiness" admin page; all behind `billing.enabled`; test-mode e2e | M6 | 6–7 d |
| M12 | AI application drafts (Pro) | Paste/stored questions; drafts from confirmed facts; char/word meter; unbacked-number warning; approve/copy/export; 100/billing-month meter; refund on error | M10, M6 | 6–8 d |
| M13 | Visual comparison & polish | Chrome pass: our build vs reference at 4 widths (layout, type, spacing, components, interactions); fix list; Lighthouse + axe; throttled mid-range Android test | M7–M12 | 2–3 d |
| M14 | Hardening & launch | Playwright e2e (onboard → match → save → limit → upgrade (test mode) → draft), RLS + usage race tests, security review, Act 843 privacy notice, backups, runbook; go-live checklist incl. Paystack live switch when approved | all | 5–7 d |

**MVP:** about 13 to 15 weeks. Data seeding runs alongside from week 3.

**Launch modes:**
- If Paystack approval is still pending, launch with **Free only**. Pro shows "coming soon" with a waitlist, and pilot users get manual Pro grants.
- Turning on billing later is a settings change plus entering the plan codes. It needs no deploy.

**After the MVP (not excluded, just not now):**
- Stripe and USD, once merchant eligibility is confirmed.
- Nigeria and other markets.
- French.
- Document vault and document-backed facts.
- Weekly new-opportunity digest.
- Teams.

**Permanently excluded:**
- Chrome autofill extension.
- Automatic submission.
- Mentor directory.
- Pitch deck directory.
- Complex investor CRM.
- Tiers beyond Free and Pro.

## Dependency graph

```mermaid
flowchart LR
  M0 -.-> M2
  M0 -.-> M13
  M1 --> M2 --> M7
  M1 --> M3 --> M5
  M1 --> M4 --> M5 --> M5b
  M4 --> M7
  M3 --> M6
  M6 --> M8
  M7 --> M8 --> M9
  M5b --> M9 --> M10 --> M12
  M6 --> M11
  M6 --> M12
  M12 --> M13 --> M14
  M11 --> M14
```

## Priorities
1. **The verification lifecycle and data tools first** (M4, M5). Seeding has to start early to reach 150 listings at 5 to 8 hours a week.
2. **Entitlements and usage before any AI feature ships** (M6). Every AI call is metered from day one.
3. **Billing is built fully but switched off by config** until Paystack approves recurring billing.
4. **The core loop:** profile → eligible matches → save → track → reminders → drafts.

## Risks and mitigations

| ID | Risk | Mitigation |
|----|------|-----------|
| R-DATA | 5–8 h/week limits verified volume (~25–45/week) | Fast split-view verification, deadline-prioritised queue, allow `partially_verified` public listings with clear labels (B-05), batch re-verify unchanged sources |
| R-TRUST | AI errors shown as fact | 3 independent statuses, DB gate on visibility, "Not confirmed" labels, AI labels |
| R-PAY-APPROVAL | Paystack merchant/recurring approval delayed | Billing config-gated; Free-only launch mode; manual Pro grants |
| R-PAY-MOMO | Mobile money doesn't auto-renew | Manual "Renew Pro" one-off charge; reminder emails before period end |
| R-ABUSE | Free AI abused via multiple accounts | Turnstile, disposable-email block, per-IP limits, one free startup per verified email, spend circuit breaker |
| R-COST | AI cost per Pro user at GHS 99 | Per-feature model choice (cheaper model for bulk ranking), caching per profile version, fair-use caps, cost dashboard |
| R-BRAND | Name unresolved (The Venture Network vs FundBridge) + trademark | Name in config/tokens; decide before M2 final assets |
| R-TAX | Ghana VAT/levies on digital services may change the effective price | Decide inclusive vs exclusive pricing (B-08) before billing goes live |
| R-PRIVACY | Act 843 / GDPR / NDPR | RLS tests, private storage, DPAs, export/delete, no AI training on user data |

## Definition of done (every milestone)
- CI is green: typecheck, lint, unit tests, RLS tests and usage-race tests where relevant.
- Responsive at 360, 768, 1024 and 1440px. axe reports no serious issues. Keyboard navigation works.
- Empty, loading, error and limit-reached states exist.
- [PLANNING.md](../PLANNING.md) is updated.
