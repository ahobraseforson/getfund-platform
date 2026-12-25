# Website audit: getfund.space (reference)

- Inspected: 25 Dec 2026.
- Method: text-only. I fetched the HTML, CSS and public JSON; no real browser was used. See [PLANNING.md §3](../PLANNING.md).
- Labels:
  - **[O]** observed.
  - **[I]** inferred from evidence.
  - **[U]** unknown or not inspectable.

---

## 1. Site map (public pages found)

All pages below returned HTTP 200 unless noted. The `/tr/` mirror exists for Turkish [O].

| Area | URL | Notes |
|------|-----|-------|
| Home | `/en/` | Sections: hero, programs (`#what`), events, how (`#how`), perks, pricing, FAQ (`#faq`), first-steps, blog |
| Onboarding | `/en/start/` | Website-first question flow ("0 of 5 answered") |
| | `/en/start/?nosite=1` | Start from an idea instead of a website |
| | `/en/start/first-steps/` (`?stage=idea\|building\|earning`) | 3-question "where are you now" guide |
| | `/en/start/?perk=<slug>` | Onboarding entry from a perk |
| Auth | `/en/signin/` (`?next=...`) | Client-rendered; content **[U]** |
| App (private) | `/en/app/matches/` (`?unlock=starter\|radar\|autopilot&interval=month`) | Behind login **[U]** |
| Directory | `/en/opportunities/` | Category overview (12,769 listings) |
| | `/en/opportunities/{grants\|accelerators\|competitions}/` | Category pages |
| | `/en/opportunities/{category}/{country}/` | SEO country pages (e.g. grants/germany) |
| | `/en/opportunities/a-z/`, `/closing-this-week/` | Index pages |
| | `/en/opportunities/{slug}-{8hex}/` | Program detail |
| Perks | `/en/perks/` | Perk catalogue + partner perks (marked "Ad") |
| Events | `/en/events/`, `?id=<source>-<id>` | List loads via JS **[U]** |
| Pricing | `/en/pricing/` (`#compare`) | Plans + full comparison table |
| Tools | `/en/deck-score/` | Free pitch-deck scorer (PDF upload) |
| | `/en/deck-generator/` | Autopilot feature page |
| Content | `/en/blog/`, `/en/guides/`, `/en/funding-stats/`, `/en/compare/`, `/en/help/`, `/en/about/`, `/en/changelog/` | SEO/content |
| Business | `/en/partner-program/` | Affiliate program |
| Legal | `/en/legal/{terms,privacy,refund,cookies,kvkk,takedown}/` | |
| Machine-readable | `/.well-known/ai-catalog.json`, `/api/v1/agent/openapi.json`, `/.well-known/mcp/server-card.json`, `/manifest.webmanifest` | Public agent API + MCP description |

## 2. Global chrome

### Header [O]
- `<header class="nav v7-nav">`.
- Logo links to `/en/`.
- Main nav: Programs (`#what`), Events, How it works (`#how`), Pricing, Blog.
- Language switcher: EN or Türkçe.
- "Log in" and a primary CTA, "Get matched", which goes to `/en/start/`.
- On mobile, a hidden `nav__menu` panel holds the same links with "Get matched" first [O]. It opens from a menu button [I].
- CSS shows a nav height of 64px or 72px, depending on breakpoint [O].
- Sticky or transparent-on-scroll behaviour: [U].

### Footer [O]
- The footer uses a paper (light) scheme. Its tagline invites founders to be first to reach programs worldwide (paraphrased).
- Link columns:
  - **Product:** How it works, What you get, Programs, All programs (A-Z), Deadlines this week, Pricing, Perks, Pitch deck scorer, Pitch deck generator, Events, Compare, Guides, Blog, Funding stats, FAQ.
  - **Legal:** Terms, Privacy, Refund, Cookies, KVKK (Türkiye), Copyright & content notices, Cookie preferences.
  - **Popular pages:** grants and accelerators and competitions by country.
  - **Company:** About, Help, Changelog, Partner program, Contact (support email), Company details, Log in.
- Badges for directory and launch sites, an EN/TR switch and a "made by" credit.

### Other global elements
- A skip link to `#main` [O].
- A cookie or consent banner exists [I]: CSS has `--fund-consent-h` and there is a "Cookie preferences" link.
- A floating help button exists [I]: `--help-bottom` and `--help-edge` tokens.
- PWA manifest [O]: theme colour `#192D21`, standalone display.

## 3. Homepage, section by section

Section IDs [O]: `fund-landing-hero`, `-programs`, `-events`, `-how`, `-perks`, `-pricing`, `-faq`, `-first-steps`, `-blog`.

### 3.1 Hero (`fund-landing-hero`)
- **Purpose:** get the founder to enter a website and start matching.
- **Content [O]:**
  - H1: "Find the grants, accelerators and competitions that fit your startup."
  - A subline about ranking fits from about 18,300 programs, investors, perks and events.
  - A website input and a "Start free" button.
  - Secondary links: "No website yet? Start with your idea" and "I don't know where to start".
- **Visual [O]:** a photo of a founder on stage. It is preloaded as AVIF, with a wide crop below 1024px and a side crop at 1024px and up (`max(50vw, 800px)`). So the layout is split on desktop and stacked on tablet and mobile [I].
- **Display type:** `--v7-fs-hero: clamp(42px, 5vw, 72px)` [O].
- **Interactive:** form validation and submit target [U]. It likely passes the URL to `/en/start/` [I].

### 3.2 Programs open for applications (`fund-landing-programs`, anchor `#what`)
- **Purpose:** show the catalogue's scale and a few real examples.
- **Stat tiles [O]:**
  - Grants 1,479, Accelerators 2,433 and Competitions 1,099. These three link to category pages.
  - Investors 6,585, Mentor programs 137 and Sample decks 1,394. These have no link.
  - Large type: `--v7-fs-stat: clamp(72px, 8vw, 120px)` [O].
- **Program cards [O]:** name, type, status ("Rolling" or "Closes Jan 20") and a logo, linking to the detail page. Shown: Y Combinator, EIC Accelerator, Techstars, Microsoft for Startups, NVIDIA Inception and 500 Global.
- **Disclaimer [O]:** logos belong to their owners, and the site is an independent guide.

### 3.3 Events (`fund-landing-events`)
- **Content [O]:**
  - Photo, then H2 "Events in every country" with a count of 776 upcoming events.
  - City filter chips: All, Grand Rapids, San Francisco, Kaduna and London. They look personalised or geo-based [I].
  - A list of 5 events showing date, title, organiser, city/country and price, plus an "All events" link.
- **Event sources [I from IDs]:** GDG (`gdg-`), Startup Grind (`startupgrind-`) and Luma (`luma-evt-`).

### 3.4 How it works (`fund-landing-how`, anchor `#how`)
- H2 [O]: "getfund fills in the application form, you send it."
- Three step cards [O]:
  1. We read your website, then ask about stage, country and team, one question at a time.
  2. We rank what fits, each with a reason, its last day to apply and reminders.
  3. We fill in the form in Chrome. This is labelled as part of Autopilot.
- A mock application card with sample data [O]:
  - Labelled "Accelerator application" with a "Filled in" status.
  - Fields: startup name, website, sector, stage, team, year founded and a problem text.
  - "Edit" and "Submit" buttons.

### 3.5 Founder perks (`fund-landing-perks`)
- H2 "Founder perks" with a count of 3,023 [O].
- A grid of 12 vendor logo tiles [O]: Cloudflare, Google Cloud, Neon, Azure, Zoom, Akamai, Alibaba Cloud, Azion, Aiven, Backblaze, BytePlus and Datadog.
  - Each tile links to `/en/start/?perk=...`, so perks are used as an onboarding hook [O].
  - The logo images have empty alt text [O].
- A "See the perks" CTA [O].

### 3.6 Plans (`fund-landing-pricing`)
- Three cards [O]: Starter $5, Radar $10 and Autopilot $20. Each lists features.
- Each card's CTA goes to sign-in with `next=/en/app/matches/?unlock=<plan>`, not to checkout [O].
- "Compare all features" links to `/en/pricing/#compare` [O].
- Social proof [O]: "500+ founders".

### 3.7 FAQ (`fund-landing-faq`, anchor `#faq`)
- Five questions [O]:
  - What is free?
  - Does it apply for me? No; Submit stays with the user.
  - Where does the data come from? Official pages, with a source link and a last-checked date.
  - Does it take a cut? No; it earns from subscriptions and perk-ad commissions.
  - Is my idea private? Yes, and it is not used for AI training.
- Accordion behaviour: [U].

### 3.8 Image break
- A full-width photo of a mentor with a team (`team-1920.webp`) [O].

### 3.9 Not sure where to start? (`fund-landing-first-steps`)
- Three stage options [O]: "I have an idea", "I'm building my product" and "I'm selling". Each links to `/en/start/first-steps/?stage=...`.

### 3.10 From the blog (`fund-landing-blog`)
- Three post cards [O]: an application guide and two weekly funding roundups.

### 3.11 Photo credits
- Wikimedia Commons, CC BY 2.0 [O]. The site uses openly licensed event photos.

## 4. Key inner pages

### Pricing (`/en/pricing/`) [O]
- A Monthly or Yearly toggle; yearly gives "2 months free".
- Autopilot is marked "Recommended".
- A future portfolio plan is mentioned: 10 startups for $79 a month, with an early-access list.
- Paddle is the merchant of record.
- The comparison table groups features under **Find**, **Keep up** and **Apply**. The full list is in [feature-inventory.md](feature-inventory.md).
- The page ends with a pre-subscribe FAQ and a website-input CTA.

### Onboarding (`/en/start/`) [O]
- A "Save and exit" link and a progress counter ("Your profile 0 of 5 answered").
- Step 1 asks "What's your startup's website?". It has "I don't have a website yet" and "I don't know where to start" escapes, and a privacy notice.
- A side panel, "Your profile – Builds as you answer", lists Idea, Stage (Q1), Based in (Q2), Company (Q2), Team (Q3) and Needs (Q4).
- So it is a split layout, with the question on the left and a live profile preview on the right [I].

### First steps (`/en/start/first-steps/`) [O]
- One-question cards with three options. Keyboard shortcuts: press 1–3 to pick and Enter to continue.

### Directory (`/en/opportunities/`) [O]
- Category sections with counts:
  - Competitions 3,902.
  - Accelerators 2,711.
  - Incubators 777.
  - Grants 2,613.
  - Programs 2,478.
- Each section shows 5 rows (name, organiser, status, type, deadline bucket) and a "See all".
- Deadline buckets: Under 7 days, Under 14 days, Under 30 days, 1 to 3 months, Over 3 months, Rolling.
- Statuses: Open, Opens soon, Rolling.

### Category page (`/en/opportunities/grants/`) [O]
- Breadcrumbs. The H1 carries the month ("Startup grants (December 2026)").
- Country chips.
- Five visible rows, then **"Locked match" placeholders** and "2,608 more grants". The rest is gated behind onboarding: "the rest stays face down".

### Program detail (`/en/opportunities/y-combinator-9aedf60f/`) [O]
- Breadcrumbs, type badge, H1, status badge and an AI-style summary paragraph.
- A "See your fit" CTA.
- A **Key facts** table:
  - Organiser, deadline, cycles, amount and type, equity, entry fee and open to.
  - Stages, sectors, format, location and application languages.
- A fit CTA, then an FAQ on who can apply and the deadline.
- Links to similar programs, more in the region and a "Compare A vs B" page.
- "Verified on <date> against the official page", plus an editor note with a source domain.
- **Change history:** dated field updates.
- "Report wrong info", and "Mentioned in" blog posts.

### Deck scorer (`/en/deck-score/`) [O]
- Free and needs no account. PDF upload up to 20 MB and 40 pages; anonymous files are deleted after 30 days.
- A stage selector (Pre-seed, Seed, Series A).
- Output: a score out of 100 and 8 dimension scores with evidence. 80 points come from AI judgement and 20 from deterministic checks.
- A results code (8 characters) to reopen a result. The rubric is public.

### Deck generator (`/en/deck-generator/`) [O]
- An Autopilot feature. It unlocks when the company brain is complete.
- 3 styles: Editorial, Paper and one more [U].
- Custom colours with a contrast check, 12 slides and 7 automated checks.
- Output: a presenter mode and a PDF.

### Events (`/en/events/`) [O]
- Country and city filters. The list loads client-side ("Loading events…"), so its contents are [U].

### Perks (`/en/perks/`) [O]
- Headline: 3,023 perks and 718 startup programs.
- Top vendor tiles with "Up to $X".
- Partner perks by category, marked "Ad" with a commission disclosure.

### Content and trust pages [O]
- **Compare:** sourced comparison against named competitors, including F6S, Gust, Instrumentl and OpenVC.
- **Funding stats:** analysis of 7,987 funding rounds.
- **Guides:** deep Türkiye programs such as TÜBİTAK and KOSGEB.
- **About:** data comes from official pages only, with a weekly Monday refresh and a daily site rebuild.
- **Changelog:** v1.12.0 on 1 Dec 2026, with a new design, website-first sign-up and a 30% welcome code.

## 5. Inside the app: what the public API reveals [O, but not used through UI]

The site publishes an OpenAPI 3.1 file and an MCP server card for a founder's own AI agent. It confirms these app concepts without logging in:

- **Tracker (queue):**
  - Stages: `saved → preparing → applied → interview → won | rejected | passed`.
  - Item types: opportunity, investor, mentor_program, deck, custom.
  - Priority: critical, high, medium, low.
- **Application status:** `drafting, needs_input, ready, submitted, archived`.
- **Question types:** short_text, long_text, single_choice, multi_choice, number, date, email, url, file and checkbox. Questions carry limits (maxChars, maxWords) and are mapped to canonical questions by rule, embedding or LLM.
- **Company brain:** confirmed facts by category (company, team, traction, market, product, funding, legal, impact, program_fit, contact). Each fact has a source (website, deck, founder…), a status (confirmed, review, rejected) and conflict detection. Reusable answers come in short, medium and long, with warnings such as `unbacked_number`.
- **Program facts:**
  - Fee: yes, no or unknown.
  - Format: remote, in_person or hybrid.
  - Window: open, rolling, upcoming or closed.
  - Apply path: form, account, email or offline.
  - Constraints: entity_required, revenue_cap, company_age, individual_only and others.
- **Documents:** deck, one_pager, financials, company_registry, cv and others.
- **Perks:** kind, offer type and redemption channel.

## 6. Responsive behaviour (from CSS) [O]

- Breakpoints in use: 600/601, 639/640, 900, 960, 1023/1024 and 1280px. The page gutter is `max(5.56%, (100% - 1280px)/2)`, so content is about 1280px wide.
- The site uses `(hover:hover)` and `(pointer:coarse)` queries, so hover effects apply only on devices with a mouse or trackpad.
- It respects `prefers-reduced-motion`; motion durations drop to 0s.
- Actual rendering at each size: [U]. Needs a browser pass.

## 7. Not inspected or unknown

- Screenshots, hover and press states, scroll animations and the counter animation ("coin" delays in CSS suggest staggered coins) [U].
- Sign-in methods and UI. The page is client-rendered and the provider is unknown.
- All authenticated screens: matches, tracker, calendar, brain, applications, settings and billing.
- The Chrome extension, the checkout flow and the emails.

---

## 8. Visual pass (M0), 25 Dec 2026

- **Method:** headless Chromium via Playwright (`apps/web/scripts/visual-pass.mjs`). The Claude in Chrome tools were still not available in this session.
- **Coverage:** real rendering, screenshots and computed styles for 8 pages at 1440, 1024, 768 and 390px.
- **Screenshots:** in `docs/reference-screens/`. They are git-ignored, private research that is never shipped.
- Items below are **[O]**, observed visually. They replace earlier [U] items where noted.

### 8.1 Global layout and chrome
- **Page canvas:** a near-black green page (`rgb(9,14,11)`). Content sits in **large light panels** (`#f3f4f1`-ish, about 28px top radius) that start below the hero and overlap it, like stacked sheets.
  - Dark sections (events, perks, FAQ) alternate with light panels.
  - The footer is a light panel with a **giant faded logo watermark** across its bottom.
- **Header** (was [U]):
  - A floating **pill bar**, inset about 60px from the edges, with a 1px light border on a translucent dark fill. 72px tall on desktop, 64px on mobile.
  - Layout: logo on the left; nav in the centre (Programs, Events, How it works, Pricing, Blog); globe icon with "EN ▾", "Log in" and a white pill CTA "Get matched" on the right.
  - `position: sticky`, but it **hides when scrolling down**: it measured top −96px after a scroll of 800px. It probably reappears on scroll-up; that was not tested.
- **Mobile header (under 1024px):**
  - Logo, "Log in" and a round outlined menu button.
  - The menu opens as a **floating dark-green rounded dropdown panel**, not a full-screen sheet. A full-width mint "Get matched" button sits on top, followed by Log in, Programs, Events, Perks, How it works, Pricing, Blog and Türkçe. The button turns into an × icon.
- **Cookie banner:** a bottom-right card on desktop and a full-width bottom bar on mobile. Text: "We ask for cookies and a session recording. Form input is masked." It has Cookie policy, Accept and Reject. This means session recording is used.
- **Help button:** a round mint button with a chat or question icon, fixed bottom-right.
- **Dark mode:** with `prefers-color-scheme: dark` the landing page looks the same. It is dark by design, and no `data-theme` attribute was set.

### 8.2 Typography (computed)
| Element | Desktop (1440/1024) | Tablet (768) | Mobile (390) |
|---|---|---|---|
| H1 (hero) | 72px / 1.02, weight 600, tracking −0.035em | 56px | 42px |
| H2 (section) | 56px / 1.02, weight 600, tracking −0.035em | 42px | 34px |
| Lead/body | 19px / 1.45, muted `rgb(170,181,174)` on dark | 18px | 17px |
| Header CTA | 14.5px, weight 500, 40px tall pill, white on dark | 16px | 16px |
- The font is **Overused Grotesk** everywhere on the landing page.
- Small caps-style **mono eyebrow labels** with a green dot appear on inner pages (e.g. "● ACCELERATOR", "● PRICING", "● WEBSITE"). The mono font is also used in pricing feature group labels.

### 8.3 Homepage sections (visual)
- **Hero:**
  - Desktop is split 50/50: dark left half with the headline, lead and a **pill URL input with an inset mint "Start free" button**, plus two underlined text links. The right half is a full-bleed photo.
  - Mobile stacks the text first and the photo below.
- **Programs panel:** a two-column layout.
  - Left: H2 plus a stats list in hairline-separated rows (label on the left, number on the right).
  - Right: a table-like list of programs with logo, name, type and status. Deadlines appear in amber text (e.g. "Closes January 20").
  - On mobile the stats become **horizontally scrolling chips**.
- **Events:** a photo on the left; on the right, H2, a horizontal row of **pill filter chips** (the active one is white), then a list of rows with a large day number and month, title and organiser, and a green "Free" tag on the right. The chips scroll sideways on mobile.
- **How it works:** a light panel with the H2 and three step texts on the left, and a **mock application form card** on the right. The card shows filled inputs, a "Filled in" status and Edit/Submit buttons, the last a black pill.
- **Founder perks:** a dark section with the H2, text and link on the left, and a grid of **rounded white logo tiles with labels** on the right (4 columns on desktop).
- **Plans:**
  - Three columns, each with the plan name, a large price with "/month", an outlined pill CTA and a feature list. The recommended plan's CTA is a filled black pill.
  - On mobile they become **stacked rows** (name on the left, price on the right, full-width CTA).
- **FAQ:** dark, with the H2 on the left and an accordion with "+" icons and hairline dividers on the right.
- **"Not sure where to start?":** a white card floating over a full-bleed team photo, with 3 outlined option pills.
- **Footer:**
  - Desktop has 4 link columns.
  - **Mobile collapses the groups into accordions** (Product, Legal, Popular pages, Company).
  - Then the company details, launch badges, EN/TR toggle, and the watermark.

### 8.4 Motion and interaction
- **Running animations seen on load:** `v7-rise` (panels rising) and `lp-in` (landing fade or slide in). The exact curves are in the CSS tokens (design-system.md A7).
- **Hover:** the header CTA and the plan CTA showed **no change** in computed background, colour, shadow or transform. Any hover effect is subtle or on a pseudo-element. **Still [U]:** card and tile hover effects. My selectors did not match those elements, so they were not measured.
- **Pricing toggle:** a Monthly/Yearly segmented pill; Monthly is a black pill. Yearly has a "2 months free" gift badge. Prices on the yearly view were not cleanly captured.

### 8.5 Inner pages
- **Onboarding `/en/start/`** (updates §4):
  - A **centred white card (about 800px, 28px radius) over a full-bleed landscape photo**.
  - The top bar is a pill holding the logo, a **segmented progress bar (8 segments) with "0 of 8"** in mono text, and an EN/TR toggle.
  - The text-only pass saw "0 of 5". The live flow now has 8 steps.
  - The card has an eyebrow ("● WEBSITE"), an H1 question, a lead, a labelled input, escape links, a privacy line, then a divider and a mint "Continue →" pill. Continue is disabled and pale until there is input.
  - On mobile, **Continue is pinned to the bottom of the screen**, and the header shows a compact "gf" mark and an exit icon.
- **Directory and grants page:**
  - A dark green page with breadcrumbs, eyebrow, H1, a listing-count pill, and country links as green text links.
  - **White rounded listing cards** show title, organiser, status chip ("● Open"), type and deadline in an amber pill ("Under 7 days").
  - **Locked results:** numbered ghost rows (#6, #7, #8) with a lock icon, and a dark overlay card ("2,606 more grants", mint CTA).
  - A sticky-looking **"See your fit" dark card in the right column**.
- **Opportunity detail:**
  - A green dark page with breadcrumbs, eyebrow and type badge, H1, a status chip and a summary.
  - A **white "Key facts" card in a 2-column grid with hairline rows**; info "?" tooltips on Rolling, Equity and Pre-seed.
  - A dark CTA band, then **dark FAQ cards**.
  - Green link lists, the "Verified on…" line with a shield icon, the editor-verified note with a quote, the change history and "Report wrong info".
  - A right column holds the "See your fit" card.
- **Pricing:**
  - Eyebrow, H1 and lead. Three cards; **Autopilot is a dark green gradient card with a mint glow and a "Recommended" badge**, and its CTA is a mint gradient pill.
  - Feature lists sit under each card, with line icons and a title plus sub-line per feature, under mono group labels.
- **Sign-in `/en/signin/`** (was [U]):
  - A **split screen**: a white left half with the form, and a dark green right half with an animated wave pattern and a **benefits carousel** (a glass card such as "5 programs fit you", with check rows, a title and prev/next arrows).
  - **Auth methods:**
    - Email plus a **6-digit code** (passwordless OTP).
    - "Sign in with a password".
    - **Continue with Google**.
    - **Continue with LinkedIn**.
  - Optional marketing opt-in checkbox and terms consent text.

### 8.6 What this means for our build (proposed)
These patterns are adopted in **our own** navy, white and green identity. Nothing is copied:
- A floating pill header that hides on scroll-down. On mobile, a dropdown menu panel with the primary CTA first.
- A dark canvas with light rounded content panels, and alternating dark and light sections.
- Fluid headings of about 72/56/42px for H1 and 56/42/34px for H2, with tight tracking, plus mono eyebrow labels.
- A pill URL input with an inset CTA in the hero.
- Onboarding as a centred card with a segmented progress bar. On mobile the Continue button is pinned to the bottom.
- Sign-in with an email one-time code (Supabase supports email OTP), Google, and optionally a password. LinkedIn is optional; decision B-14.
- Listing cards with status and deadline chips. Locked-result rows for Free limits.
- A detail page with a Key facts grid and a right-hand fit card.
- Mobile: chips that scroll sideways, stacked plan rows, and footer accordions.
- We **won't** use session recording, unless you decide otherwise; it would need an explicit consent banner.

### 8.7 Still not verified
- Hover effects on cards and tiles.
- Whether the header reappears on scroll-up.
- Yearly prices on the toggle.
- Anything inside the logged-in app.
A pass in real Chrome (`claude --chrome`) or a slower scripted pass can close these. It isn't blocking M2.
