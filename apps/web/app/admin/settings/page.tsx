import type { Metadata } from "next";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand/eyebrow";
import { ActionForm, SubmitButton } from "@/components/app/action-form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/features/identity";
import { SETTINGS, SETTING_KEYS, getSettings, listSettingRows, updateSetting, type SettingKey } from "@/features/settings";
import { z } from "zod";

export const metadata: Metadata = { title: "Settings" };

export default function AdminSettingsPage() {
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <Eyebrow>Admin</Eyebrow>
        <h1 className="mt-3 text-h2 font-semibold">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Feature switches and limits. Every change is logged. Secrets (API keys) are never stored here.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
        <SettingsList />
      </Suspense>
    </div>
  );
}

async function SettingsList() {
  const user = await requireStaff("/admin/settings");
  const canEdit = user.role === "admin";
  const [settings, rows] = await Promise.all([getSettings(), listSettingRows()]);
  const meta = new Map(rows.map((r) => [r.key, r]));
  const missing = SETTING_KEYS.filter((k) => !meta.has(k));

  const groups = Object.groupBy(SETTING_KEYS, (k) => SETTINGS[k].group);

  return (
    <div className="space-y-10">
      {!canEdit && <p className="rounded-2xl bg-info-soft px-4 py-3 text-sm text-info">You can view settings. Only admins can change them.</p>}
      {missing.length > 0 && (
        <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning" role="alert">
          {missing.length} setting(s) are missing from the database. Run the latest migration. Defaults are in use.
        </p>
      )}
      {Object.entries(groups).map(([group, keys]) => (
        <section key={group} aria-labelledby={`g-${group}`} className="space-y-3">
          <h2 id={`g-${group}`} className="text-h3 font-semibold">{group}</h2>
          <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
            {keys!.map((key) => (
              <li key={key} className="px-5 py-4">
                <SettingRow settingKey={key} value={settings[key]} description={meta.get(key)?.description ?? null} canEdit={canEdit && meta.has(key)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SettingRow({ settingKey, value, description, canEdit }: { settingKey: SettingKey; value: unknown; description: string | null; canEdit: boolean }) {
  const def = SETTINGS[settingKey];
  const id = `s-${settingKey.replace(/\W/g, "-")}`;
  const schema = def.schema as z.ZodType;

  let control: React.ReactNode;
  if (schema instanceof z.ZodBoolean) {
    control = (
      <label className="flex items-center gap-2 text-sm">
        <input id={id} type="checkbox" name="value" defaultChecked={value === true} disabled={!canEdit} className="size-4 accent-green-ink" />
        On
      </label>
    );
  } else if (schema instanceof z.ZodEnum) {
    control = (
      <select id={id} name="value" defaultValue={String(value)} disabled={!canEdit} className="h-10 rounded-xl border border-input bg-card px-3 text-sm">
        {(schema.options as string[]).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else {
    control = (
      <span className="flex items-center gap-2">
        <Input id={id} name="value" type="number" step="any" defaultValue={String(value)} disabled={!canEdit} className="h-10 w-28 rounded-xl tabular" />
        {def.unit && <span className="text-sm text-muted-foreground">{def.unit}</span>}
      </span>
    );
  }

  return (
    <ActionForm action={updateSetting} successMessage={`Saved: ${def.label}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <input type="hidden" name="key" value={settingKey} />
      <div className="min-w-0 flex-1 basis-72">
        <label htmlFor={id} className="font-medium">{def.label}</label>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        <p className="mt-1 font-mono text-xs text-muted-foreground">{settingKey}</p>
      </div>
      <div className="flex items-center gap-3">
        {control}
        {canEdit && <SubmitButton size="sm" variant="outline">Save</SubmitButton>}
      </div>
    </ActionForm>
  );
}
