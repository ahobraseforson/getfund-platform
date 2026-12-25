import { describe, expect, it } from "vitest";
import { utcToZonedLocal, zonedLocalToUtc } from "./zoned-time";
import { parseOpportunityForm } from "./opportunity-form";
import { checkState, describeCheck, type CheckSubject } from "./checks";

describe("zoned time", () => {
  it("converts Accra (UTC+0) and Lagos (UTC+1) wall clocks to UTC", () => {
    expect(zonedLocalToUtc("2027-01-31T23:59", "Africa/Accra")).toBe("2027-01-31T23:59:00.000Z");
    expect(zonedLocalToUtc("2027-01-31T23:59", "Africa/Lagos")).toBe("2027-01-31T22:59:00.000Z");
    expect(zonedLocalToUtc("2027-01-31T23:59", "Africa/Nairobi")).toBe("2027-01-31T20:59:00.000Z");
  });

  it("handles daylight saving time", () => {
    expect(zonedLocalToUtc("2027-07-01T12:00", "Europe/London")).toBe("2027-07-01T11:00:00.000Z");
    expect(zonedLocalToUtc("2027-01-01T12:00", "Europe/London")).toBe("2027-01-01T12:00:00.000Z");
    expect(zonedLocalToUtc("2027-07-01T12:00", "America/New_York")).toBe("2027-07-01T16:00:00.000Z");
  });

  it("round-trips for the edit form", () => {
    for (const tz of ["Africa/Accra", "Africa/Lagos", "America/New_York", "Asia/Dubai"]) {
      const iso = zonedLocalToUtc("2027-03-15T17:30", tz)!;
      expect(utcToZonedLocal(iso, tz)).toBe("2027-03-15T17:30");
    }
  });

  it("rejects malformed input", () => {
    expect(zonedLocalToUtc("31/01/2027", "Africa/Accra")).toBeNull();
    expect(zonedLocalToUtc("2027-01-31T23:59", "Mars/Olympus")).toBeNull();
    expect(utcToZonedLocal(null, "Africa/Accra")).toBe("");
  });
});

function form(fields: Record<string, string | string[]>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) fd.append(k, x);
  return fd;
}

const base = { title: "Ghana Climate Grant", type: "grant" };

describe("opportunity form", () => {
  it("parses a full listing, converting the deadline to UTC", () => {
    const r = parseOpportunityForm(form({
      ...base,
      official_url: "https://funder.example/grant",
      apply_url: "https://funder.example/apply",
      apply_path: "form",
      deadline_local: "2027-01-31T23:59",
      deadline_tz: "Africa/Lagos",
      amount_max: "50,000",
      currency: "GHS",
      eligible_country_iso2: ["GH", "NG"],
      stages: ["idea", "seed"],
      is_rolling: "on",
      organization_name: "Sample Foundation",
    }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.row).toMatchObject({
      title: "Ghana Climate Grant", deadline: "2027-01-31T22:59:00.000Z", deadline_tz: "Africa/Lagos",
      amount_max: 50000, currency: "GHS", eligible_country_iso2: ["GH", "NG"], stages: ["idea", "seed"],
      is_rolling: true, equity_stated: false, summary: null, amount_min: null,
    });
    expect(r.organizationName).toBe("Sample Foundation");
  });

  it("defaults enums to unknown and the time zone to Accra", () => {
    const r = parseOpportunityForm(form(base));
    expect(r.ok && r.row).toMatchObject({ apply_path: "unknown", fee: "unknown", deadline_tz: "Africa/Accra", deadline: null });
  });

  it("reports field errors", () => {
    const r = parseOpportunityForm(form({
      title: "x", type: "grant", official_url: "funder.example", amount_min: "10", amount_max: "5", deadline_local: "soon",
    }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.fieldErrors).sort()).toEqual(["amount_max", "currency", "deadline_local", "official_url", "title"]);
  });

  it("rejects unknown types and stages", () => {
    expect(parseOpportunityForm(form({ ...base, type: "lottery" })).ok).toBe(false);
    expect(parseOpportunityForm(form({ ...base, stages: ["unicorn"] })).ok).toBe(false);
  });

  it("ignores a typed organisation name when an existing one is selected", () => {
    const r = parseOpportunityForm(form({ ...base, organization_id: "1c4a1d6a-8a0e-4a8b-9a51-0d1a2c3b4e5f", organization_name: "Typo Org" }));
    expect(r.ok && r.organizationName).toBeNull();
  });
});

const subject: CheckSubject = {
  official_url: "https://funder.example", apply_url: null, apply_path: "unknown",
  amount_min: null, amount_max: "50000.00", currency: "GHS", amount_kind: "grant", amount_note: null,
  equity_percent: null, equity_stated: true, fee: "no",
  deadline: "2027-01-31T23:59:00Z", deadline_tz: "Africa/Accra", opens_at: null, is_rolling: false, window_status: "open",
  stages: [], sector_slugs: ["agritech"], eligible_country_iso2: ["GH"], eligible_region_codes: ["west_africa"], requirementCount: 2,
};

describe("check descriptions", () => {
  it("summarise the values a verifier must compare", () => {
    expect(describeCheck("funding_amount", subject)).toEqual([
      { label: "Amount", value: "Up to GHS 50,000" },
      { label: "Kind", value: "grant" },
      { label: "Equity", value: "None (stated)" },
      { label: "Fee to apply", value: "no" },
    ]);
    expect(describeCheck("application_url", subject).every((l) => l.value === null)).toBe(true);
    expect(describeCheck("application_deadline", subject)[0]!.value).toMatch(/31 Jan 2027, 23:59 GMT/);
    expect(describeCheck("eligibility_requirements", subject)[2]!.value).toBe("2 listed below");
  });

  it("distinguish confirmed, changed and unchecked", () => {
    expect(checkState("official_source", ["official_source"], ["official_source"])).toBe("confirmed");
    expect(checkState("funding_amount", [], ["funding_amount"])).toBe("changed");
    expect(checkState("application_url", [], [])).toBe("unchecked");
  });
});
