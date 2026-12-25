"use client";

import { useActionState, useId, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  AmountKind, ApplyPathKind, DeliveryFormat, FeeStatus, OpportunityType, StartupStage, WindowStatus,
} from "@tvn/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
// Type-only imports: erased at build time, so no server code reaches the browser.
import type { ActionState, OpportunityFormDefaults, ReferenceData } from "@/features/data-ops";

export type { OpportunityFormDefaults };

const human = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const selectClass =
  "h-10 w-full rounded-xl border border-input bg-card px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-invalid:border-critical";

export function OpportunityForm({
  action,
  reference,
  defaults = {},
  timeZones,
  candidateId,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  reference: ReferenceData;
  defaults?: OpportunityFormDefaults;
  timeZones: readonly string[];
  /** Set when the form was pre-filled from an AI candidate; the candidate is marked promoted on save. */
  candidateId?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const errors = state.fieldErrors ?? {};
  const [orgMode, setOrgMode] = useState<"existing" | "new">(
    defaults.organization_id || (!defaults.organization_name && reference.organizations.length) ? "existing" : "new",
  );

  const tz = defaults.deadline_tz ?? "Africa/Accra";
  const zones = timeZones.includes(tz) ? timeZones : [tz, ...timeZones];

  return (
    <form action={formAction} className="space-y-10" noValidate>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {candidateId && <input type="hidden" name="candidate_id" value={candidateId} />}

      {state.error && (
        <p className="rounded-2xl bg-critical-soft px-4 py-3 text-sm text-critical" role="alert">{state.error}</p>
      )}

      <Fieldset title="Basics">
        <Field label="Title" name="title" error={errors.title} className="md:col-span-2">
          {(p) => <Input {...p} defaultValue={defaults.title} required maxLength={200} className="h-10 rounded-xl" />}
        </Field>
        <Field label="Type" name="type" error={errors.type}>
          {(p) => (
            <select {...p} defaultValue={defaults.type ?? "grant"} className={selectClass}>
              {OpportunityType.values.map((v) => <option key={v} value={v}>{human(v)}</option>)}
            </select>
          )}
        </Field>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor={orgMode === "existing" ? "organization_id" : "organization_name"}>Funder / organisation</Label>
            <button type="button" className="text-xs underline underline-offset-4" onClick={() => setOrgMode(orgMode === "existing" ? "new" : "existing")}>
              {orgMode === "existing" ? "Add a new one" : "Pick an existing one"}
            </button>
          </div>
          {orgMode === "existing" ? (
            <select id="organization_id" name="organization_id" defaultValue={defaults.organization_id ?? ""} className={selectClass}>
              <option value="">Not set</option>
              {reference.organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          ) : (
            <Input id="organization_name" name="organization_name" defaultValue={defaults.organization_name ?? ""} placeholder="e.g. Tony Elumelu Foundation" maxLength={200} className="h-10 rounded-xl" />
          )}
        </div>
        <Field label="Summary" name="summary" error={errors.summary} className="md:col-span-2" hint="Plain language, 1–3 sentences. Written by us, not copied.">
          {(p) => <textarea {...p} defaultValue={defaults.summary ?? ""} rows={3} maxLength={2000} className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm" />}
        </Field>
      </Fieldset>

      <Fieldset title="Links" description="Covered by the Official source and Apply link checks.">
        <Field label="Official page" name="official_url" error={errors.official_url} hint="The funder's own page for this opportunity.">
          {(p) => <Input {...p} type="url" defaultValue={defaults.official_url ?? ""} placeholder="https://" className="h-10 rounded-xl" />}
        </Field>
        <Field label="Apply link" name="apply_url" error={errors.apply_url}>
          {(p) => <Input {...p} type="url" defaultValue={defaults.apply_url ?? ""} placeholder="https://" className="h-10 rounded-xl" />}
        </Field>
        <Field label="How to apply" name="apply_path" error={errors.apply_path}>
          {(p) => (
            <select {...p} defaultValue={defaults.apply_path ?? "unknown"} className={selectClass}>
              {ApplyPathKind.values.map((v) => <option key={v} value={v}>{human(v)}</option>)}
            </select>
          )}
        </Field>
      </Fieldset>

      <Fieldset title="Dates" description="Covered by the Deadline check. Enter times as shown on the official page, in its time zone.">
        <Field label="Deadline" name="deadline_local" error={errors.deadline_local}>
          {(p) => <Input {...p} type="datetime-local" defaultValue={defaults.deadline_local} className="h-10 rounded-xl" />}
        </Field>
        <Field label="Time zone" name="deadline_tz" error={errors.deadline_tz}>
          {(p) => (
            <select {...p} defaultValue={tz} className={selectClass}>
              {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
            </select>
          )}
        </Field>
        <Field label="Opens" name="opens_local" error={errors.opens_local}>
          {(p) => <Input {...p} type="datetime-local" defaultValue={defaults.opens_local} className="h-10 rounded-xl" />}
        </Field>
        <Field label="Window" name="window_status" error={errors.window_status}>
          {(p) => (
            <select {...p} defaultValue={defaults.window_status ?? "unknown"} className={selectClass}>
              {WindowStatus.values.map((v) => <option key={v} value={v}>{human(v)}</option>)}
            </select>
          )}
        </Field>
        <Check name="is_rolling" label="Rolling: applications reviewed as they arrive" defaultChecked={defaults.is_rolling} />
      </Fieldset>

      <Fieldset title="Money" description="Covered by the Amount check.">
        <Field label="Minimum amount" name="amount_min" error={errors.amount_min}>
          {(p) => <Input {...p} inputMode="decimal" defaultValue={defaults.amount_min} className="h-10 rounded-xl tabular" />}
        </Field>
        <Field label="Maximum amount" name="amount_max" error={errors.amount_max}>
          {(p) => <Input {...p} inputMode="decimal" defaultValue={defaults.amount_max} className="h-10 rounded-xl tabular" />}
        </Field>
        <Field label="Currency" name="currency" error={errors.currency}>
          {(p) => (
            <select {...p} defaultValue={defaults.currency ?? ""} className={selectClass}>
              <option value="">Not stated</option>
              {reference.currencies.map((c) => <option key={c.code} value={c.code}>{c.code}: {c.name}</option>)}
            </select>
          )}
        </Field>
        <Field label="Kind of funding" name="amount_kind" error={errors.amount_kind}>
          {(p) => (
            <select {...p} defaultValue={defaults.amount_kind ?? "unknown"} className={selectClass}>
              {AmountKind.values.map((v) => <option key={v} value={v}>{human(v)}</option>)}
            </select>
          )}
        </Field>
        <Field label="Amount note" name="amount_note" error={errors.amount_note} hint='e.g. "Up to $100k plus mentoring"'>
          {(p) => <Input {...p} defaultValue={defaults.amount_note ?? ""} maxLength={300} className="h-10 rounded-xl" />}
        </Field>
        <Field label="Equity taken (%)" name="equity_percent" error={errors.equity_percent}>
          {(p) => <Input {...p} inputMode="decimal" defaultValue={defaults.equity_percent} className="h-10 rounded-xl tabular" />}
        </Field>
        <Field label="Fee to apply" name="fee" error={errors.fee}>
          {(p) => (
            <select {...p} defaultValue={defaults.fee ?? "unknown"} className={selectClass}>
              {FeeStatus.values.map((v) => <option key={v} value={v}>{human(v)}</option>)}
            </select>
          )}
        </Field>
        <Check name="equity_stated" label="The page states whether equity is taken" defaultChecked={defaults.equity_stated} />
      </Fieldset>

      <Fieldset title="Who can apply" description="Covered by the Eligibility and Where checks. Leave empty for no restriction.">
        <ChoiceGroup legend="Stages" name="stages" options={StartupStage.values.map((v) => ({ value: v, label: human(v) }))} selected={defaults.stages} error={errors.stages} />
        <ChoiceGroup legend="Regions" name="eligible_region_codes" options={reference.regions.map((r) => ({ value: r.code, label: r.name }))} selected={defaults.eligible_region_codes} error={errors.eligible_region_codes} />
        <ChoiceGroup legend="Countries" name="eligible_country_iso2" options={reference.countries.map((c) => ({ value: c.iso2, label: c.name }))} selected={defaults.eligible_country_iso2} error={errors.eligible_country_iso2} scroll />
        <ChoiceGroup legend="Sectors" name="sector_slugs" options={reference.sectors.map((s) => ({ value: s.slug, label: s.name }))} selected={defaults.sector_slugs} error={errors.sector_slugs} scroll />
      </Fieldset>

      <Fieldset title="Format">
        <Field label="Format" name="format" error={errors.format}>
          {(p) => (
            <select {...p} defaultValue={defaults.format ?? "unknown"} className={selectClass}>
              {DeliveryFormat.values.map((v) => <option key={v} value={v}>{human(v)}</option>)}
            </select>
          )}
        </Field>
        <Field label="City" name="city" error={errors.city}>
          {(p) => <Input {...p} defaultValue={defaults.city ?? ""} className="h-10 rounded-xl" />}
        </Field>
        <Field label="Country (where it runs)" name="country_iso2" error={errors.country_iso2}>
          {(p) => (
            <select {...p} defaultValue={defaults.country_iso2 ?? ""} className={selectClass}>
              <option value="">Not set</option>
              {reference.countries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}
            </select>
          )}
        </Field>
      </Fieldset>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-border bg-background/95 px-4 py-4 backdrop-blur">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          {defaults.id ? "Save changes" : "Create draft"}
        </Button>
        <p className="text-sm text-muted-foreground">
          {defaults.id ? "Changing a value un-confirms the check that covers it." : "New listings start hidden and unverified."}
        </p>
      </div>
    </form>
  );
}

function Fieldset({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-h3 font-semibold" aria-hidden>{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 grid gap-5 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Field({
  label, name, error, hint, className, children,
}: {
  label: string; name: string; error?: string; hint?: string; className?: string;
  children: (props: { id: string; name: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const describedBy = [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={name}>{label}</Label>
      {children({ id: name, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && !error && <p id={`${name}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${name}-error`} className="text-sm text-critical">{error}</p>}
    </div>
  );
}

function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-start gap-2 self-end text-sm md:col-span-2">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-4 accent-green-ink" />
      {label}
    </label>
  );
}

function ChoiceGroup({
  legend, name, options, selected = [], error, scroll,
}: {
  legend: string; name: string; options: { value: string; label: string }[]; selected?: string[]; error?: string; scroll?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="md:col-span-2" aria-describedby={error ? `${id}-err` : undefined}>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className={cn("mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3", scroll && "max-h-52 overflow-y-auto rounded-xl border border-border p-3")}>
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o.value} defaultChecked={selected.includes(o.value)} className="size-4 accent-green-ink" />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p id={`${id}-err`} className="mt-1 text-sm text-critical">{error}</p>}
    </fieldset>
  );
}
