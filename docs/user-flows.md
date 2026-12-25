# User flows

Each flow lists its steps, the screens involved and the edge cases.

Labels:
- **[O]** the step was seen on the reference site.
- **[P]** proposed.
- **[U]** the reference behaviour is unknown.

## F1. Visitor → matches (website-first onboarding)

```mermaid
flowchart LR
  A[Home hero: enter URL] --> B[/start: URL prefilled/]
  B --> C{Analyse site}
  C -->|ok| D[Profile draft shown in side panel]
  C -->|fails/no site| E[Idea path: describe idea]
  D --> F[Ask missing fields one by one]
  E --> F
  F --> G{Signed in?}
  G -->|no| H[Sign up: magic link / Google]
  G -->|yes| I[Run matching]
  H --> I
  I --> J[Matches page: best per category free, rest locked]
```

1. The visitor enters a URL in the hero and presses "Start free" [O].
2. `/start` shows the URL. We fetch and analyse it in the background, with a skeleton state [P].
3. The side panel "Your profile" fills from the analysis [O shows the panel; analysis UX is P].
4. The questions cover only the missing fields: stage, based in, company, team and needs [O lists these slots].
   - Keys 1–9 pick an option and Enter continues [O on first-steps].
5. "Save and exit" keeps a draft [O]. Before sign-in the draft lives in local storage; after sign-in, in the database [P].
6. Sign-up happens at the latest responsible moment, right before showing matches [P].
   - When it happens on the reference is [U]. Plan CTAs go to sign-in with a `next` URL [O].
7. Matches show the free tier [O].

**Edge cases:**
- The site is unreachable, a single-page JS app with no text, or non-English. Fall back to asking the questions.
- Malicious URLs, such as private IPs, are blocked by the SSRF guard.
- A duplicate startup for the same user is offered to resume.

## F2. Idea-only founder

1. "No website yet? Start with your idea" → `/start?nosite=1` [O].
2. Free-text idea, then the same question flow. Claude structures the idea into sector, problem and customer [P].

## F3. "I don't know where to start"

1. `/start/first-steps` asks "Where are you right now?": idea, building or selling [O].
2. Three questions lead to a suggested event, program and perk [O, per homepage copy].
3. A CTA leads into full onboarding [P].

## F4. Browse directory (SEO entry)

1. A search engine leads to a category, country or program page [O].
2. The program page shows key facts, eligibility FAQ, verified date and similar programs [O].
3. "See your fit" leads to onboarding with `?program=<id>`. After onboarding, the fit for that program is shown first [P].
4. On a category page, the rows after the first five are "locked" and point to onboarding [O].

## F5. Upgrade / checkout

1. A user hits a locked match or a gated feature and sees the plan sheet. The reference's app path is `/app/matches?unlock=<plan>&interval=` [O].
2. Monthly or yearly toggle, then checkout through Paystack or Stripe [P]. The reference uses Paddle [O].
3. The webhook updates `subscriptions`, and gated features unlock immediately [P].
4. Manage in the billing portal: change plan, cancel or download invoices [P].

**Edge cases:** a failed payment gives a grace period of 3 days, then a downgrade; refund per policy.

## F6. Track an application

1. From a match, "Save" creates a tracker item at stage `saved` [O: stage names from API].
2. Board columns: Saved → Preparing → Applied → Interview → Won / Rejected / Passed [O].
3. Due date from the program deadline, plus priority and notes [O].
4. Reminder emails and an ICS feed [O, per pricing copy].
5. Mark applied, or report an application made elsewhere [O in API].

## F7. Prepare an application with AI (Phase 2)

1. "Prepare" on a tracker item creates an application with status `drafting` [O: statuses].
2. The program's questions load. They come from a stored form template or are pasted in by the user [O mentions server and template sources; P for paste].
3. Each question is mapped to a canonical question and answered from **confirmed brain facts** [O concept].
   - Missing facts become "gaps" that ask the founder [O: `needs_input`].
4. The founder edits and approves each answer, with the limit meter shown [O: approve per answer].
5. Status becomes `ready`. Export or copy, or use the Chrome extension in Phase 3.
6. The founder submits on the program's site and marks it `submitted` [O].

## F8. Company brain (Phase 2)

1. Sources: profile answers, website, uploaded deck or one-pager [O].
2. Claude extracts facts with a quote and source. The founder confirms or rejects each fact; conflicts are flagged [O concept].
3. A coverage meter shows the share of common questions answerable [O: `coverage`].

## F9. Chrome extension autofill (Phase 3)

1. Install the extension and connect it with a personal key [O, per help page].
2. On a program's form page, press "Fill this form". Fields are matched to approved answers and filled [O].
3. Sign-in, CAPTCHA, declarations, Next, Submit and payment stay with the user [O].
4. Confirmation-page detection saves proof and moves the item to Applied [O].

## F10. Admin: keep data fresh

1. Weekly job: re-check stale listings against official URLs, close passed deadlines and flag changes [O describes the reference's process].
2. An AI extraction proposes field changes. An editor approves them, and the change history is recorded [P, mirroring O's history display].
3. The reports inbox from "Report wrong info" goes to an editor and gets resolved [O button; P workflow].

## F11. Account lifecycle

1. Sign up, then confirm email (magic link), then onboarding.
2. Settings: profile, notifications, team invites (Phase 2), billing.
3. Data export (JSON) and account deletion. Deletion cascades and is logged [P].
