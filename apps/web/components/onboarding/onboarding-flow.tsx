"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Pencil, Search } from "lucide-react";
import {
  MAX_SECTORS,
  NEED_OPTIONS,
  REVENUE_OPTIONS,
  STAGE_OPTIONS,
  STEPS,
  TRAIT_OPTIONS,
  firstMissingStep,
  normalizeWebsite,
  progress,
  draftToInput,
  saveStartupProfile,
  type ProfileDraft,
  type StepKey,
} from "@/features/startups/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const DRAFT_KEY = "tvn:onboarding-draft:v1";

type Country = { iso2: string; name: string; is_launch_market?: boolean };
type Sector = { slug: string; name: string };
type Step = StepKey | "review";

const FOUNDER_COUNTS = [1, 2, 3, 4, 5] as const;

/**
 * Onboarding: one question at a time, skipping what's already answered, with a live
 * "Your profile" panel. Answers stay in this browser until the founder signs in and saves.
 */
export function OnboardingFlow({
  countries,
  sectors,
  signedIn,
  initial,
  initialUrl,
  mode = "start",
}: {
  countries: Country[];
  sectors: Sector[];
  signedIn: boolean;
  /** The saved profile, when editing. */
  initial?: ProfileDraft | null;
  /** From the home page "enter your website" box. */
  initialUrl?: string | null;
  mode?: "start" | "edit";
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<ProfileDraft>(() => initial ?? {});
  const [step, setStep] = useState<Step>(() => (mode === "edit" ? "review" : "start"));
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const loaded = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // Restore an unfinished draft from this browser (start mode only), then apply ?url=.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    if (mode !== "start") return;
    let saved: ProfileDraft = {};
    try {
      saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as ProfileDraft;
    } catch {}
    let website = saved.website ?? null;
    if (initialUrl) {
      try {
        website = normalizeWebsite(initialUrl) ?? website;
      } catch {}
    }
    const merged: ProfileDraft = { ...(initial ?? {}), ...saved, ...(website ? { website, no_website: false } : {}) };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage after hydration
    setDraft(merged);
    setStep(firstMissingStep(merged));
  }, [initial, initialUrl, mode]);

  // Keep the draft in this browser while answering.
  useEffect(() => {
    if (!loaded.current || mode !== "start") return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [draft, mode]);

  // Move focus to the new question for keyboard and screen-reader users.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const update = useCallback((patch: Partial<ProfileDraft>) => {
    setError(null);
    setDraft((d) => ({ ...d, ...patch }));
  }, []);

  const countryName = useMemo(() => new Map(countries.map((c) => [c.iso2, c.name])), [countries]);
  const sectorName = useMemo(() => new Map(sectors.map((s) => [s.slug, s.name])), [sectors]);

  const index = STEPS.findIndex((s) => s.key === step);

  const validate = (): string | null => {
    if (step === "start") {
      if (draft.no_website) return draft.idea_text?.trim() ? null : "Tell us about your idea in a sentence or two.";
      try {
        return normalizeWebsite(draft.website) ? null : "Add your website, or choose “No website yet”.";
      } catch (e) {
        return (e as Error).message;
      }
    }
    if (step === "review" || step === "extras") return null;
    const s = STEPS.find((x) => x.key === step)!;
    if (s.done(draft)) return null;
    return {
      name: "Add your startup's name.",
      stage: "Pick the stage that fits best.",
      location: "Pick the country you're based in.",
      company: "Choose yes or no.",
      team: "How many founders are there?",
      sectors: "Pick at least one sector.",
      needs: "Pick at least one kind of support.",
    }[s.key as string] ?? null;
  };

  const next = () => {
    const problem = validate();
    if (problem) return setError(problem);
    if (step === "start" && draft.website) {
      try {
        update({ website: normalizeWebsite(draft.website) });
      } catch {}
    }
    // Only ask what's still missing; "Extras" is always offered once before the review.
    const after = STEPS.slice(index + 1).find((s) => s.key === "extras" || !s.done(draft));
    setStep(after?.key ?? "review");
  };

  const back = () => {
    setError(null);
    if (step === "review") return setStep("extras");
    const prev = STEPS[index - 1];
    if (prev) setStep(prev.key);
  };

  const saveAndExit = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
    router.push(signedIn ? "/app" : "/");
  };

  const save = () => {
    if (!signedIn) {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {}
      router.push(`/signin?next=${encodeURIComponent("/start/finish")}`);
      return;
    }
    startSaving(async () => {
      const res = await saveStartupProfile(draftToInput(draft));
      if (!res.ok) {
        setError(res.error);
        if (res.signIn) router.push(`/signin?next=${encodeURIComponent("/start/finish")}`);
        return;
      }
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      router.push(mode === "edit" ? "/app?saved=1" : "/app?welcome=1");
    });
  };

  // Keys 1–9 pick an option on single-choice questions; Enter continues.
  const choices = singleChoices(step);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName)) return;
      if (e.key === "Enter" && step !== "review") {
        e.preventDefault();
        next();
        return;
      }
      const n = Number(e.key);
      const pick = choices?.[n - 1];
      if (pick && n >= 1) {
        e.preventDefault();
        update(pick);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const pct = step === "review" ? 100 : progress(draft);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-labelledby="question" className="light min-w-0 rounded-[1.75rem] bg-card p-6 text-foreground shadow-float sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {step === "review" ? "Review" : `Question ${index + 1} of ${STEPS.length}`}
          </p>
          {mode === "start" && (
            <button type="button" onClick={saveAndExit} className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Save and exit
            </button>
          )}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Profile complete" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>

        <div className="mt-8 min-h-[22rem]">
          <Question
            step={step}
            draft={draft}
            update={update}
            countries={countries}
            sectors={sectors}
            countryName={countryName}
            sectorName={sectorName}
            goTo={setStep}
            headingRef={heading}
          />
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-critical-soft px-4 py-3 text-sm text-critical">{error}</p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          {step !== "start" && !(mode === "edit" && step === "review") ? (
            <Button type="button" variant="ghost" size="lg" onClick={back}><ArrowLeft data-icon="inline-start" aria-hidden /> Back</Button>
          ) : <span />}
          {step === "review" ? (
            <Button type="button" size="lg" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden /> : <Check data-icon="inline-start" aria-hidden />}
              {signedIn ? (mode === "edit" ? "Save changes" : "Save my profile") : "Save and create free account"}
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={next}>
              Continue <ArrowRight data-icon="inline-end" aria-hidden />
            </Button>
          )}
        </div>
        {step !== "review" && choices && (
          <p className="mt-4 hidden text-xs text-muted-foreground sm:block">Tip: press 1–{choices.length} to choose, Enter to continue.</p>
        )}
      </section>

      <ProfilePanel draft={draft} countryName={countryName} sectorName={sectorName} goTo={setStep} current={step} />
    </div>
  );
}

/** The patch each number key applies on single-choice questions. */
function singleChoices(step: Step): Partial<ProfileDraft>[] | null {
  if (step === "stage") return STAGE_OPTIONS.map((o) => ({ stage: o.value }));
  if (step === "company") return [{ is_incorporated: true }, { is_incorporated: false }];
  if (step === "team") return FOUNDER_COUNTS.map((n) => ({ founder_count: n }));
  return null;
}

type QuestionProps = {
  step: Step;
  draft: ProfileDraft;
  update: (p: Partial<ProfileDraft>) => void;
  countries: Country[];
  sectors: Sector[];
  countryName: Map<string, string>;
  sectorName: Map<string, string>;
  goTo: (s: Step) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
};

function Title({ children, hint, headingRef }: { children: React.ReactNode; hint?: React.ReactNode; headingRef: QuestionProps["headingRef"] }) {
  return (
    <div className="mb-6">
      <h1 id="question" ref={headingRef} tabIndex={-1} className="text-h3 font-semibold outline-none sm:text-h2">{children}</h1>
      {hint && <p className="mt-2 text-muted-foreground">{hint}</p>}
    </div>
  );
}

const fieldLabel = "mb-1.5 block text-sm font-medium";
const bigInput = "h-12 rounded-xl px-4 text-base md:text-base";
const selectClass = "h-12 w-full rounded-xl border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function Question(props: QuestionProps) {
  const { step, draft, update, countries, sectors, headingRef } = props;

  switch (step) {
    case "start":
      return (
        <div>
          <Title headingRef={headingRef} hint="We'll use it to match you with funding that fits. Nothing is shared with funders.">
            {draft.no_website ? "Tell us about your idea" : "What's your startup's website?"}
          </Title>
          {draft.no_website ? (
            <div>
              <label htmlFor="idea" className={fieldLabel}>Your idea, in a few sentences</label>
              <textarea
                id="idea"
                rows={5}
                maxLength={2000}
                value={draft.idea_text ?? ""}
                onChange={(e) => update({ idea_text: e.target.value })}
                placeholder="Who has the problem, what it is, and how you'll solve it."
                className="w-full rounded-xl border border-input bg-transparent px-4 py-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
              <button type="button" onClick={() => update({ no_website: false })} className="mt-3 text-sm font-medium text-primary-ink underline-offset-4 hover:underline">
                I have a website
              </button>
            </div>
          ) : (
            <div>
              <label htmlFor="website" className={fieldLabel}>Website</label>
              <Input
                id="website"
                inputMode="url"
                autoComplete="url"
                spellCheck={false}
                placeholder="yourstartup.com"
                value={draft.website ?? ""}
                onChange={(e) => update({ website: e.target.value })}
                className={bigInput}
              />
              <button type="button" onClick={() => update({ no_website: true })} className="mt-3 text-sm font-medium text-primary-ink underline-offset-4 hover:underline">
                No website yet? Start with your idea
              </button>
            </div>
          )}
        </div>
      );

    case "name":
      return (
        <div className="space-y-5">
          <Title headingRef={headingRef}>What&apos;s your startup called?</Title>
          <div>
            <label htmlFor="name" className={fieldLabel}>Name</label>
            <Input id="name" maxLength={120} value={draft.name ?? ""} onChange={(e) => update({ name: e.target.value })} className={bigInput} />
          </div>
          <div>
            <label htmlFor="one-liner" className={fieldLabel}>What it does, in one line <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Input id="one-liner" maxLength={200} placeholder="e.g. Mobile credit for smallholder farmers in Ghana" value={draft.one_liner ?? ""} onChange={(e) => update({ one_liner: e.target.value })} className={bigInput} />
          </div>
        </div>
      );

    case "stage":
      return (
        <div>
          <Title headingRef={headingRef} hint="Many programmes only take startups at certain stages.">Where are you right now?</Title>
          <Choices
            name="stage"
            options={STAGE_OPTIONS.map((o) => ({ key: o.value, label: o.label, hint: o.hint }))}
            selected={draft.stage ? [draft.stage] : []}
            onToggle={(v) => update({ stage: v as ProfileDraft["stage"] })}
            numbered
          />
        </div>
      );

    case "location":
      return (
        <div className="space-y-5">
          <Title headingRef={headingRef} hint="Most funding is limited to certain countries, so this matters most.">Where are you based?</Title>
          <div>
            <label htmlFor="country" className={fieldLabel}>Country</label>
            <CountrySelect id="country" countries={countries} value={draft.country_iso2 ?? ""} onChange={(v) => update({ country_iso2: v || null })} />
          </div>
          <div>
            <label htmlFor="city" className={fieldLabel}>City <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Input id="city" maxLength={80} value={draft.city ?? ""} onChange={(e) => update({ city: e.target.value })} className={bigInput} />
          </div>
        </div>
      );

    case "company":
      return (
        <div className="space-y-5">
          <Title headingRef={headingRef} hint="Some funders only take registered companies; others are for founders who haven't registered yet.">Is your startup a registered company?</Title>
          <Choices
            name="incorporated"
            options={[{ key: "yes", label: "Yes, it's registered" }, { key: "no", label: "Not yet" }]}
            selected={draft.is_incorporated === true ? ["yes"] : draft.is_incorporated === false ? ["no"] : []}
            onToggle={(v) => update({ is_incorporated: v === "yes" })}
            numbered
          />
          {draft.is_incorporated && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-country" className={fieldLabel}>Registered in</label>
                <CountrySelect
                  id="reg-country"
                  countries={countries}
                  value={draft.registration_country ?? draft.country_iso2 ?? ""}
                  onChange={(v) => update({ registration_country: v || null })}
                />
              </div>
              <div>
                <label htmlFor="founded" className={fieldLabel}>Year founded <span className="font-normal text-muted-foreground">(optional)</span></label>
                <Input
                  id="founded"
                  inputMode="numeric"
                  maxLength={4}
                  value={draft.founded_year ?? ""}
                  onChange={(e) => update({ founded_year: toInt(e.target.value) })}
                  className={bigInput}
                />
              </div>
            </div>
          )}
        </div>
      );

    case "team":
      return (
        <div className="space-y-5">
          <Title headingRef={headingRef}>How many founders are there?</Title>
          <Choices
            name="founders"
            layout="row"
            options={FOUNDER_COUNTS.map((n) => ({ key: String(n), label: n === 5 ? "5+" : String(n) }))}
            selected={draft.founder_count ? [String(Math.min(draft.founder_count, 5))] : []}
            onToggle={(v) => update({ founder_count: Number(v) })}
            numbered
          />
          <div className="max-w-xs">
            <label htmlFor="team-size" className={fieldLabel}>People on the team, including founders <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Input id="team-size" inputMode="numeric" value={draft.team_size ?? ""} onChange={(e) => update({ team_size: toInt(e.target.value) })} className={bigInput} />
          </div>
        </div>
      );

    case "sectors":
      return <SectorStep {...props} sectors={sectors} />;

    case "needs":
      return (
        <div>
          <Title headingRef={headingRef} hint="Pick all that apply.">What kind of support are you looking for?</Title>
          <Choices
            name="needs"
            multi
            options={NEED_OPTIONS.map((o) => ({ key: o.value, label: o.label, hint: o.hint }))}
            selected={draft.needs ?? []}
            onToggle={(v) => update({ needs: toggle(draft.needs ?? [], v) as ProfileDraft["needs"] })}
            columns
          />
        </div>
      );

    case "extras":
      return (
        <div className="space-y-6">
          <Title headingRef={headingRef} hint="Both are optional. They help with funding that has revenue limits or targets certain founders.">A couple of extras</Title>
          <fieldset>
            <legend className={fieldLabel}>Yearly revenue</legend>
            <Choices
              name="revenue"
              options={REVENUE_OPTIONS.map((o) => ({ key: o.value, label: o.label }))}
              selected={draft.revenue_band ? [draft.revenue_band] : []}
              onToggle={(v) => update({ revenue_band: draft.revenue_band === v ? null : (v as ProfileDraft["revenue_band"]) })}
              columns
            />
          </fieldset>
          <fieldset>
            <legend className={fieldLabel}>Does any of this describe your founding team?</legend>
            <p className="mb-3 text-sm text-muted-foreground">
              Only if you&apos;d like to see programmes for these groups. We never show it to anyone, and you can remove it at any time.
            </p>
            <Choices
              name="traits"
              multi
              layout="row"
              options={TRAIT_OPTIONS.map((o) => ({ key: o.value, label: o.label }))}
              selected={draft.founder_traits ?? []}
              onToggle={(v) => update({ founder_traits: toggle(draft.founder_traits ?? [], v) as ProfileDraft["founder_traits"] })}
            />
          </fieldset>
        </div>
      );

    case "review":
      return <Review {...props} />;
  }
}

function SectorStep({ draft, update, sectors, headingRef }: QuestionProps) {
  const [q, setQ] = useState("");
  const chosen = draft.sector_slugs ?? [];
  const shown = sectors.filter((s) => chosen.includes(s.slug) || s.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div>
      <Title headingRef={headingRef} hint={`Pick up to ${MAX_SECTORS}. ${chosen.length} chosen.`}>What sector are you in?</Title>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="sector-search" className="sr-only">Search sectors</label>
        <Input id="sector-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sectors" className="h-11 rounded-xl pl-10 text-base md:text-base" />
      </div>
      <Choices
        name="sectors"
        multi
        layout="row"
        options={shown.map((s) => ({ key: s.slug, label: s.name, disabled: !chosen.includes(s.slug) && chosen.length >= MAX_SECTORS }))}
        selected={chosen}
        onToggle={(v) => update({ sector_slugs: toggle(chosen, v) })}
      />
      {shown.length === 0 && <p className="text-sm text-muted-foreground">No sector matches “{q}”. Try a broader word.</p>}
    </div>
  );
}

function Review({ draft, countryName, sectorName, goTo, headingRef }: QuestionProps) {
  const rows = summaryRows(draft, countryName, sectorName);
  return (
    <div>
      <Title headingRef={headingRef} hint="Check your answers. You can change any of them later from your dashboard.">Here&apos;s your profile</Title>
      <dl className="divide-y divide-border rounded-2xl border border-border">
        {rows.map((r) => (
          <div key={r.step} className="flex items-start gap-4 px-4 py-3">
            <dt className="w-24 shrink-0 text-sm text-muted-foreground sm:w-32">{r.label}</dt>
            <dd className="min-w-0 flex-1 text-sm break-words">{r.value ?? <span className="text-muted-foreground">Not answered</span>}</dd>
            <button type="button" onClick={() => goTo(r.step)} className="inline-flex items-center gap-1 text-sm font-medium text-primary-ink underline-offset-4 hover:underline">
              <Pencil className="size-3.5" aria-hidden /> Edit<span className="sr-only"> {r.label.toLowerCase()}</span>
            </button>
          </div>
        ))}
      </dl>
    </div>
  );
}

function summaryRows(d: ProfileDraft, countryName: Map<string, string>, sectorName: Map<string, string>) {
  const stage = STAGE_OPTIONS.find((s) => s.value === d.stage);
  const rows: { step: StepKey; label: string; value: string | null }[] = [
    { step: "start", label: d.no_website ? "Idea" : "Website", value: d.no_website ? (d.idea_text?.trim() || null) : (d.website || null) },
    { step: "name", label: "Name", value: [d.name, d.one_liner].filter(Boolean).join(" · ") || null },
    { step: "stage", label: "Stage", value: stage?.label ?? null },
    { step: "location", label: "Based in", value: d.country_iso2 ? [d.city, countryName.get(d.country_iso2)].filter(Boolean).join(", ") : null },
    {
      step: "company", label: "Company",
      value: d.is_incorporated === true
        ? `Registered in ${countryName.get(d.registration_country ?? d.country_iso2 ?? "") ?? "—"}${d.founded_year ? `, ${d.founded_year}` : ""}`
        : d.is_incorporated === false ? "Not registered yet" : null,
    },
    {
      step: "team", label: "Team",
      value: d.founder_count ? `${d.founder_count >= 5 ? "5+" : d.founder_count} founder${d.founder_count === 1 ? "" : "s"}${d.team_size ? `, ${d.team_size} people` : ""}` : null,
    },
    { step: "sectors", label: "Sectors", value: d.sector_slugs?.length ? d.sector_slugs.map((s) => sectorName.get(s) ?? s).join(", ") : null },
    { step: "needs", label: "Looking for", value: d.needs?.length ? d.needs.map((n) => NEED_OPTIONS.find((o) => o.value === n)?.label ?? n).join(", ") : null },
    {
      step: "extras", label: "Extras",
      value: [
        REVENUE_OPTIONS.find((r) => r.value === d.revenue_band)?.label,
        ...(d.founder_traits ?? []).map((t) => TRAIT_OPTIONS.find((o) => o.value === t)?.label),
      ].filter(Boolean).join(" · ") || null,
    },
  ];
  return rows;
}

function ProfilePanel({ draft, countryName, sectorName, goTo, current }: { draft: ProfileDraft; countryName: Map<string, string>; sectorName: Map<string, string>; goTo: (s: Step) => void; current: Step }) {
  const rows = summaryRows(draft, countryName, sectorName);
  return (
    <aside aria-label="Your profile" className="light hidden h-fit rounded-[1.75rem] bg-card p-6 text-foreground shadow-card lg:sticky lg:top-28 lg:block">
      <h2 className="font-semibold">Your profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">Fills in as you answer.</p>
      <ol className="mt-5 space-y-3">
        {rows.map((r) => {
          const done = Boolean(r.value);
          return (
            <li key={r.step}>
              <button
                type="button"
                onClick={() => goTo(r.step)}
                aria-current={current === r.step ? "step" : undefined}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                  current === r.step && "bg-muted",
                )}
              >
                <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border", done ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                  {done && <Check className="size-3" aria-hidden />}
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{r.label}</span>
                  <span className="block truncate text-muted-foreground">{r.value ?? (r.step === "extras" ? "Optional" : "To answer")}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

function Choices({
  name, options, selected, onToggle, multi = false, numbered = false, layout = "list", columns = false,
}: {
  name: string;
  options: { key: string; label: string; hint?: string; disabled?: boolean }[];
  selected: string[];
  onToggle: (key: string) => void;
  multi?: boolean;
  numbered?: boolean;
  layout?: "list" | "row";
  columns?: boolean;
}) {
  return (
    <div
      role={multi ? "group" : "radiogroup"}
      aria-label={name}
      className={cn(layout === "row" ? "flex flex-wrap gap-2" : cn("grid gap-2", columns && "sm:grid-cols-2"))}
    >
      {options.map((o, i) => {
        const on = selected.includes(o.key);
        return (
          <button
            key={o.key}
            type="button"
            role={multi ? "checkbox" : "radio"}
            aria-checked={on}
            disabled={o.disabled}
            onClick={() => onToggle(o.key)}
            className={cn(
              "flex items-center gap-3 border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40",
              layout === "row" ? "rounded-full px-4 py-2 text-sm" : "rounded-2xl px-4 py-3.5",
              on ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border hover:border-foreground/30 hover:bg-muted",
            )}
          >
            {numbered && layout === "list" && (
              <kbd className={cn("grid size-6 shrink-0 place-items-center rounded-md border text-xs font-medium", on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>{i + 1}</kbd>
            )}
            {multi && layout === "row" && on && <Check className="size-3.5" aria-hidden />}
            <span className="min-w-0">
              <span className="block font-medium">{o.label}</span>
              {o.hint && <span className="block text-sm text-muted-foreground">{o.hint}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function CountrySelect({ id, countries, value, onChange }: { id: string; countries: Country[]; value: string; onChange: (v: string) => void }) {
  const launch = countries.filter((c) => c.is_launch_market);
  const rest = countries.filter((c) => !c.is_launch_market);
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
      <option value="">Choose a country</option>
      {launch.length > 0 && (
        <optgroup label="Launch markets">
          {launch.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}
        </optgroup>
      )}
      <optgroup label={launch.length ? "All African countries" : "Countries"}>
        {rest.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}
      </optgroup>
    </select>
  );
}

function toggle<T extends string>(list: T[], v: string): T[] {
  return list.includes(v as T) ? list.filter((x) => x !== v) : [...list, v as T];
}

function toInt(v: string): number | null {
  const n = Number.parseInt(v.replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}
