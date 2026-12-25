# Design system

- **Part A** records the reference site's tokens, read from its CSS [O].
- **Part B** is **our proposed** system. It follows the same structure with our own identity, so we don't ship a copy.

---

## Part A: Reference tokens (observed)

### A1. Colour

The palette is a deep forest green, a mint/emerald accent and a gold highlight, in light and dark themes (`[data-theme=light|dark]`).

| Role | Light | Dark / on-forest | Notes |
|------|-------|------------------|-------|
| Brand forest (page bg in hero/footer, PWA theme) | `#192d21` | — | also `--forest-deep #13241a`, `--forest-3 #254d3b` |
| Background | `#eef1f3` | `#0f1211` | |
| Surface / card | `#ffffff` | `#161a19` (or `#1f3528` on forest) | `--surface-2/3` steps |
| Text | `#192d21` | `#f1f3f2` | `--text-2 #4a5a50`, `--text-3 #55655b` |
| Primary | `#254d3b` | `#53d39b` (mint/"money") | `--primary-soft` tints |
| Accent mint | `#8ae3bd` / `#34d399` | | used in gradients and focus |
| Emerald | `#21714e` | `#53d39b` | `--v7-emerald #047857` |
| Gold | `#f2b53a` | | `--gold-deep #b7791f`, `--gold-text #9a5b07` |
| Critical | `#c62828` | `#f87171` | |
| Border | `#d0d7d4` | `#ffffff14` | strong `#889890` |
| Gradient "flow" | `linear-gradient(90deg,#53d39b,#8ae3bd 70%,#f2b53a)` | | progress or decorative |

### A2. Typography

| Token | Value |
|-------|-------|
| UI / body font | **Geist** (`--font-sans`), mono **Geist Mono** |
| Display font | **Jost** (`--font-display`) |
| Landing (v7) font | **Overused Grotesk** (`--v7-font`, preloaded woff2) |
| Body | 16px (landing 15px) |
| Lead | `clamp(17px, 15.9px + .29vw, 20px)` (landing 18px) |
| H3 | `clamp(19px, 17.9px + .29vw, 22px)` |
| H2 | `clamp(30px, 24px + 1.52vw, 46px)` (landing `clamp(46px, 5.2vw, 76px)`) |
| H1 | `clamp(32px, 25px + 1.8vw, 50px)` |
| Display / hero | `clamp(40px, 28px + 3.05vw, 72px)` (landing `clamp(42px, 5vw, 72px)`) |
| Big stat | `clamp(72px, 8vw, 120px)` |
| Price | `clamp(44px, 3.4vw, 56px)` |
| UI / label / small / min | 15 / 13 / 14 / 12 px |
| Weights | 400, 500, 600 |

### A3. Spacing scale (4px base)
- `s-1` to `s-12`: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96 and 128px.
- Section padding: `clamp(56px, 6vw, 88px)`.
- Gutters: 16, 24 and 40px. Card padding: 16 to 26px.

### A4. Radius
- xs 6, sm 10, md 14 (default `--radius`), lg 20, xl 28 and full 999px.
- Pills and avatars use the full radius. Cards mostly use lg.

### A5. Shadows and elevation
- **shadow-1** is a hairline ring: `0 1px 2px #192d210f, 0 0 0 1px #192d211f`.
- **shadow-2** is a lifted card: adds `0 16px 40px -16px #192d213d`.
- **shadow-key** is for primary buttons: an inset mint edge with a soft mint glow, plus a pressed variant.
- "Glass" panels: a translucent forest gradient with an inset 1px edge.

### A6. Controls
- Control heights: 40, 44, 48, 52, 54 and 56px.
- The focus ring is `0 0 0 4px` in primary at about 18% alpha.
- Buttons come in four variants: `--dark`, `--ink`, `--ghost` and `--danger`. Hover changes the background; pressing uses a 120ms duration.

### A7. Motion
- Durations: hover 160ms, press 120ms, state 240ms and reveal 500ms.
- Easing: out `cubic-bezier(.22,1,.36,1)`, in-out `cubic-bezier(.4,0,.2,1)` and expo `cubic-bezier(.16,1,.3,1)`.
- All durations drop to 0 under `prefers-reduced-motion`.
- Other motion found in CSS: a shimmer text effect, staggered "coin" animation delays and an offer "spin/sheen".

### A8. Layout
- Maximum content width is about 1280px, with page margins of `max(5.56%, (100% − 1280px)/2)`. Some containers reach 1360px.
- Text columns are 560 to 760px wide.
- Nav height: 64px on mobile, 72px on desktop.
- Breakpoints: 640, 900, 1024 and 1280px. Mobile is under 640px; tablet is 640 to 1023px.
- The hero uses `100svh`-based sizing, capped at 1000px.

---

## Part B: Our design system (proposed)

**Principles**
- Calm and credible: the product handles money and deadlines.
- Data-dense where users are working, generous where we are marketing.
- Accessible by default: WCAG 2.2 AA, keyboard-first flows like the reference's "press 1–3".

### B1. Implementation
- Tailwind CSS v4 with CSS variables in `app/globals.css`.
- shadcn/ui components themed by the semantic tokens below.
- Light and dark themes with `next-themes`, using the `data-theme` attribute.
- Fonts with `next/font`:
  - **Inter** or **Geist** for the UI.
  - A distinct display face, e.g. **Fraunces**, **Space Grotesk** or **Sora**. This is an open decision for brand (D-01).

### B2. Semantic tokens (names fixed now, values set once the brand is chosen)

```
--background  --foreground  --surface  --surface-2  --surface-3
--text-2  --text-3  --border  --border-strong  --input  --ring
--primary  --primary-foreground  --primary-soft
--accent  --accent-foreground  --highlight (gold-like)
--success  --warning  --critical  --info  (+ -soft variants)
--brand-deep (hero/footer ground)
```

**Brand palette, The Venture Network [D]:** deep navy, white and vibrant green, in a premium fintech style. These are proposed starting values, tuned in M2 with contrast tests:

| Token | Light | Dark |
|-------|-------|------|
| `--brand-deep` (hero/footer ground) | `#0B1B3A` navy | `#0B1B3A` |
| `--background` | `#F7F9FC` | `#070F22` |
| `--surface` | `#FFFFFF` | `#0F1F3F` |
| `--foreground` | `#0B1B3A` | `#F3F6FB` |
| `--text-2` / `--text-3` | `#3A4A66` / `#5B6A85` | `#B8C3D6` / `#8C9AB3` |
| `--primary` (vibrant green) | `#00B86B` (on white use `#00995A` for text) | `#22D884` |
| `--primary-foreground` | `#FFFFFF` | `#04150D` |
| `--primary-soft` | `#E3F8EE` | `#22D8841F` |
| `--accent` (secondary, sparing) | `#3B82F6` blue | `#60A5FA` |
| `--border` | `#E2E8F0` | `#FFFFFF14` |
| `--critical` / `--warning` / `--success` | `#D92D20` / `#F59E0B` / `#00995A` | `#F97066` / `#FBBF24` / `#22D884` |

- Green is for actions and positive status. Navy is for ground and text.
- **No gold or mint**, so we stay distinct from the reference's forest, mint and gold.
- Type: **Inter** or **Geist** for UI and numbers, plus a confident geometric display face (e.g. **Sora** or **Manrope**). Tabular numerals for amounts.
- Every text and background pair must reach a 4.5:1 contrast ratio, checked in CI with a token contrast test.

### B3. Scales (adopted as is; they are generic)
- **Spacing:** 4px base, `1–12` → 4/8/12/16/20/24/32/40/56/72/96/128.
- **Radius:** 6/10/14/20/28/full.
- **Type:** fluid `clamp()` scale with steps min/sm/ui/body/lead/h3/h2/h1/display/stat.
- **Motion:** 120/160/240/500ms. Every animation is wrapped in `motion-safe:`.
- **Breakpoints:** Tailwind defaults (sm 640, md 768, lg 1024, xl 1280); container max 1280px.

### B4. Core components (shadcn/ui based)

| Component | Variants / notes |
|-----------|------------------|
| Button | primary, secondary, ghost, outline, destructive, link; sizes sm 36 / md 44 / lg 52; loading state |
| Input / URL input | with inline submit (hero), error + helper text |
| Badge / StatusPill | Open, Rolling, Opens soon, Closing soon, Closed; fit score |
| Card | ProgramCard, PerkCard, EventRow, StatTile, PlanCard, StepCard |
| KeyFacts table | definition-list on mobile, 2-col grid on desktop |
| Filter bar | chips with counts, multi-select country, sort |
| Stepper / QuestionCard | one question per screen, keyboard shortcuts, progress |
| ProfilePreview | live side panel that fills as you answer |
| LockedCard | blurred / "face-down" placeholder for gated matches |
| Kanban board | tracker stages; drag-and-drop (dnd-kit) |
| Calendar | month/agenda views of deadlines |
| AnswerEditor | textarea with char/word limit meter, draft/approved state, source chip |
| Accordion (FAQ), Tabs, Dialog, Sheet (mobile nav), Toast, Tooltip, Skeleton, EmptyState |

### B5. Layout patterns
- **Marketing:** full-bleed sections with a 1280px container and section padding of `clamp(56px,6vw,88px)`.
- **App shell:**
  - Desktop has a left sidebar: Matches, Tracker, Calendar, Brain, Documents, Perks, Settings.
  - Mobile has a top bar and bottom tabs.
- **Onboarding:** a two-column layout with the question on the left and the profile preview on the right. On mobile they stack, and the preview becomes a collapsible sheet.

### B6. Accessibility checklist
- Skip link, landmarks and one H1 per page.
- Visible focus rings (4px ring token).
- All images have alt text. Decorative images get an empty alt. This fixes the reference's empty-alt logos, which carry meaning.
- Forms have labels, `aria-describedby` errors and error summaries.
- Never rely on colour alone for status: pair it with an icon or text.
- Reduced motion is respected. Touch targets are at least 44px.

---

## Part C: As built (M2, 25 Dec 2026)

The source of truth is `apps/web/app/globals.css`. This section summarises what was implemented and supersedes the proposed values in B2 where they differ.

- **Fonts** (next/font):
  - Inter for UI and body (`--font-inter`).
  - Sora for headings (`--font-sora`).
  - Geist Mono for eyebrow labels and code.
- **Palette, light scheme:**
  - Background `#f5f7fb`, cards `#ffffff`, text navy `#0b1b3a`, muted text `#4f5d77`.
  - Primary vibrant green `#12c779` with navy text `#06142c`. Green ink `#007a47` for green text and the focus ring.
- **Palette, dark scheme:**
  - Canvas `#060f22`, cards `#0e1b36`, text `#f3f6fb`.
  - Primary `#22d884` with dark text `#04150d`.
- **Status colours:** success, warning, info and critical, each with a soft background.
- **Scopes:**
  - `.dark` gives the navy canvas.
  - `.light` re-applies the light tokens inside a dark section, for light panels on a dark page.
  - The `dark:` variant ignores anything inside a nested `.light`.
- **Contrast:** `lib/design/contrast.test.ts` checks 17 text/background pairs in both schemes against WCAG AA (4.5:1, or 3:1 for the focus ring). It runs in CI.
  - It caught the original green focus ring, which was 2.1:1 on light. The ring now uses green ink.
- **Type scale utilities:** `text-display` (42→72), `text-h1` (34→56), `text-h2` (28→44), `text-h3` (19→22), `text-lead` (17→19), `text-stat`, `text-eyebrow`. They are fluid between 390px and 1440px viewports.
- **Other utilities:** `eyebrow`, `container-page` (1280px with fluid gutters), `panel` (28px radius), `tabular`. Shadows: `shadow-card`, `shadow-float`, `shadow-glow`. Animations: `animate-rise`, `animate-fade-in`. Reduced motion disables both.
- **`cn()`** (`lib/utils.ts`) is a tailwind-merge set up to know our custom sizes, radii and shadows, so `text-h3` correctly overrides a component's `text-sm`.
- **shadcn/ui** (Radix base) components, restyled:
  - Button: pill shapes; sizes 36, 44 and 52; variants default, contrast, outline, secondary, ghost, destructive and link.
  - Badge: status variants success, warning, info, critical and neutral.
  - Also included: Input, Label, Card, Dialog, Sheet, Accordion, Tabs, Tooltip, Skeleton, Separator, Toast and DropdownMenu.
- **Brand components** (`components/brand/`):
  - `Logo` and `LogoMark`. The mark is a placeholder.
  - `Eyebrow`.
  - `Section` (light, dark or panel tones) and `SectionHeading`.
  - `UrlStartForm`: a GET form to `/start`, so it works without JavaScript.
  - `SiteHeader`: a floating pill that hides on scroll-down. On mobile, a dropdown menu with the primary action first and Log in inside the menu.
  - `VerificationPill`, `ExpirationPill` and `NotConfirmed`, following the display rules in `status.ts` (PRD §6.4, unit-tested).
- **Showcase:** `/dev/ui`, development only; it returns 404 in production.
