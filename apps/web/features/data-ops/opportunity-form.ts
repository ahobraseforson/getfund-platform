import { z } from "zod";
import {
  AmountKind, ApplyPathKind, DeliveryFormat, FeeStatus, OpportunityType, StartupStage, WindowStatus,
} from "@tvn/shared";
import { isValidTimeZone, zonedLocalToUtc } from "./zoned-time";

/**
 * Parses the admin opportunity form (FormData) into a row for public.opportunities.
 * Empty inputs become null. Codes (countries, sectors…) are validated again by the database.
 */
const text = (max: number) =>
  z.string().trim().max(max).transform((s) => (s === "" ? null : s));

const url = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : s))
  .refine((s) => s === null || /^https?:\/\/[^\s]+\.[^\s]+/i.test(s), { error: "Enter a full link starting with https://" });

const money = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : Number(s.replace(/[, ]/g, ""))))
  .refine((n) => n === null || (Number.isFinite(n) && n >= 0), { error: "Enter a positive number" });

const code = (re: RegExp) => z.array(z.string().regex(re));

const formSchema = z
  .object({
    title: z.string().trim().min(3, { error: "Title needs at least 3 characters" }).max(200),
    type: OpportunityType.schema,
    organization_id: z.union([z.literal(""), z.uuid()]).transform((s) => s || null),
    organization_name: text(200),
    summary: text(2000),
    official_url: url,
    apply_url: url,
    apply_path: ApplyPathKind.schema,
    window_status: WindowStatus.schema,
    is_rolling: z.boolean(),
    opens_local: z.string(),
    deadline_local: z.string(),
    deadline_tz: z.string().refine(isValidTimeZone, { error: "Unknown time zone" }),
    amount_min: money,
    amount_max: money,
    currency: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]).transform((s) => s || null),
    amount_kind: AmountKind.schema,
    amount_note: text(300),
    equity_percent: money.refine((n) => n === null || n <= 100, { error: "Equity must be 0–100%" }),
    equity_stated: z.boolean(),
    fee: FeeStatus.schema,
    format: DeliveryFormat.schema,
    city: text(120),
    country_iso2: z.union([z.literal(""), z.string().regex(/^[A-Z]{2}$/)]).transform((s) => s || null),
    eligible_country_iso2: code(/^[A-Z]{2}$/),
    eligible_region_codes: code(/^[a-z_]+$/),
    stages: z.array(StartupStage.schema),
    sector_slugs: code(/^[a-z0-9-]+$/),
  })
  .superRefine((v, ctx) => {
    if (v.amount_min !== null && v.amount_max !== null && v.amount_max < v.amount_min) {
      ctx.addIssue({ code: "custom", path: ["amount_max"], message: "Maximum is less than minimum" });
    }
    if ((v.amount_min !== null || v.amount_max !== null) && !v.currency) {
      ctx.addIssue({ code: "custom", path: ["currency"], message: "Choose the currency of the amount" });
    }
    for (const key of ["opens_local", "deadline_local"] as const) {
      if (v[key] && !zonedLocalToUtc(v[key], v.deadline_tz)) {
        ctx.addIssue({ code: "custom", path: [key], message: "Enter a valid date and time" });
      }
    }
  });

export type OpportunityFormValues = z.output<typeof formSchema>;

export type OpportunityRow = Omit<OpportunityFormValues, "opens_local" | "deadline_local" | "organization_name"> & {
  opens_at: string | null;
  deadline: string | null;
};

export type ParseResult =
  | { ok: true; row: OpportunityRow; organizationName: string | null }
  | { ok: false; fieldErrors: Record<string, string> };

export function parseOpportunityForm(fd: FormData): ParseResult {
  const str = (k: string) => fd.get(k)?.toString() ?? "";
  const parsed = formSchema.safeParse({
    title: str("title"),
    type: str("type"),
    organization_id: str("organization_id"),
    organization_name: str("organization_name"),
    summary: str("summary"),
    official_url: str("official_url"),
    apply_url: str("apply_url"),
    apply_path: str("apply_path") || "unknown",
    window_status: str("window_status") || "unknown",
    is_rolling: fd.get("is_rolling") === "on",
    opens_local: str("opens_local"),
    deadline_local: str("deadline_local"),
    deadline_tz: str("deadline_tz") || "Africa/Accra",
    amount_min: str("amount_min"),
    amount_max: str("amount_max"),
    currency: str("currency"),
    amount_kind: str("amount_kind") || "unknown",
    amount_note: str("amount_note"),
    equity_percent: str("equity_percent"),
    equity_stated: fd.get("equity_stated") === "on",
    fee: str("fee") || "unknown",
    format: str("format") || "unknown",
    city: str("city"),
    country_iso2: str("country_iso2"),
    eligible_country_iso2: fd.getAll("eligible_country_iso2").map(String),
    eligible_region_codes: fd.getAll("eligible_region_codes").map(String),
    stages: fd.getAll("stages").map(String),
    sector_slugs: fd.getAll("sector_slugs").map(String),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, fieldErrors };
  }

  const { opens_local, deadline_local, organization_name, ...rest } = parsed.data;
  return {
    ok: true,
    organizationName: rest.organization_id ? null : organization_name,
    row: {
      ...rest,
      opens_at: opens_local ? zonedLocalToUtc(opens_local, rest.deadline_tz) : null,
      deadline: deadline_local ? zonedLocalToUtc(deadline_local, rest.deadline_tz) : null,
    },
  };
}
