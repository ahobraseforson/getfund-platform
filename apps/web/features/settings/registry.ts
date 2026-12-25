import { z } from "zod";

/**
 * App settings registry (technical-architecture.md §14).
 * Each key's type, default and admin label live here; the database row holds the current value.
 * The seed in supabase/migrations/*_identity_settings.sql must list the same keys (tested).
 */
type SettingDef<S extends z.ZodType> = {
  schema: S;
  default: z.infer<S>;
  label: string;
  group: "Billing" | "AI" | "Data" | "Sign-up";
  unit?: string;
};

const def = <S extends z.ZodType>(d: SettingDef<S>) => d;

export const SETTINGS = {
  "billing.enabled": def({ schema: z.boolean(), default: false, label: "Pro checkout enabled", group: "Billing" }),
  "billing.paystack_mode": def({ schema: z.enum(["test", "live"]), default: "test", label: "Paystack mode", group: "Billing" }),
  "billing.usd_enabled": def({ schema: z.boolean(), default: false, label: "USD prices allowed", group: "Billing" }),
  "billing.grace_days": def({ schema: z.number().int().min(0).max(30), default: 3, label: "Grace period after failed renewal", group: "Billing", unit: "days" }),
  "ai.daily_spend_cap_usd": def({ schema: z.number().min(0).max(10_000), default: 20, label: "Daily AI spend cap (all users)", group: "AI", unit: "USD" }),
  "ai.per_user_daily_cap_usd": def({ schema: z.number().min(0).max(1_000), default: 1, label: "Daily AI spend cap (per user)", group: "AI", unit: "USD" }),
  "data.stale_after_days": def({ schema: z.number().int().min(1).max(365), default: 30, label: "Re-verify verified listings after", group: "Data", unit: "days" }),
  "data.closing_soon_days": def({ schema: z.number().int().min(1).max(90), default: 14, label: "\"Closing soon\" threshold", group: "Data", unit: "days" }),
  "signup.turnstile_enabled": def({ schema: z.boolean(), default: true, label: "Bot check on sign-in", group: "Sign-up" }),
  "signup.block_disposable_email": def({ schema: z.boolean(), default: true, label: "Block disposable email addresses", group: "Sign-up" }),
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]["schema"]>;
export type Settings = { [K in SettingKey]: SettingValue<K> };

export const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];

export function isSettingKey(key: string): key is SettingKey {
  return Object.hasOwn(SETTINGS, key);
}

/** Merge stored rows over defaults. Invalid stored values fall back to the default (and are reported). */
export function resolveSettings(rows: { key: string; value: unknown }[]): { settings: Settings; invalid: string[] } {
  const settings = Object.fromEntries(SETTING_KEYS.map((k) => [k, SETTINGS[k].default])) as Settings;
  const invalid: string[] = [];
  for (const row of rows) {
    if (!isSettingKey(row.key)) continue;
    const parsed = SETTINGS[row.key].schema.safeParse(row.value);
    if (parsed.success) (settings as Record<string, unknown>)[row.key] = parsed.data;
    else invalid.push(row.key);
  }
  return { settings, invalid };
}

/** Parse a raw form value (string from a form field) into the setting's type. */
export function parseSettingInput(key: SettingKey, raw: FormDataEntryValue | null): z.ZodSafeParseResult<unknown> {
  const s = SETTINGS[key].schema;
  let value: unknown = raw;
  if (s instanceof z.ZodBoolean) value = raw === "on" || raw === "true";
  else if (s instanceof z.ZodNumber) value = raw === null || raw === "" ? NaN : Number(raw);
  return s.safeParse(value);
}
