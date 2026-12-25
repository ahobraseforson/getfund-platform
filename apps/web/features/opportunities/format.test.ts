import { describe, expect, it } from "vitest";
import { CATEGORIES, categoryBySlug, categoryOfType, confirmedFields, directoryHref, formatAmount, formatDate, formatDeadline, jsonLd, windowLabel } from "./format";

describe("formatAmount", () => {
  it("formats ranges, caps and floors", () => {
    expect(formatAmount(5000, 50000, "GHS")).toBe("GHS 5,000 – 50,000");
    expect(formatAmount(null, 100000, "USD")).toBe("Up to USD 100,000");
    expect(formatAmount("1000000", null, "NGN")).toBe("From NGN 1,000,000");
    expect(formatAmount(2500, 2500, "GHS")).toBe("GHS 2,500");
  });
  it("returns null when nothing is set", () => {
    expect(formatAmount(null, null, "GHS")).toBeNull();
    expect(formatAmount("", "", null)).toBeNull();
  });
});

describe("dates", () => {
  it("formats in the deadline's own time zone", () => {
    // 23:30 UTC on 31 Mar is already 1 Apr in Lagos (UTC+1).
    expect(formatDate("2027-03-31T23:30:00Z", "Africa/Lagos")).toBe("1 Apr 2027");
    expect(formatDate("2027-03-31T23:30:00Z", "Africa/Accra")).toBe("31 Mar 2027");
  });
  it("shows the time unless it's the end of the day", () => {
    expect(formatDeadline("2027-03-31T16:00:00Z", "Africa/Lagos")).toBe("31 Mar 2027, 17:00 Lagos time (WAT)");
    expect(formatDeadline("2027-03-31T23:59:00Z", null)).toBe("31 Mar 2027 (Accra time (GMT))");
  });
  it("labels the application window", () => {
    const base = { deadline: null, deadline_tz: null, is_rolling: false, window_status: "open", opens_at: null };
    expect(windowLabel({ ...base, deadline: "2027-01-10T12:00:00Z" })).toBe("Closes 10 Jan 2027");
    expect(windowLabel({ ...base, is_rolling: true })).toBe("Rolling: apply any time");
    expect(windowLabel({ ...base, window_status: "upcoming" })).toBe("Opening soon");
    expect(windowLabel(base)).toBe("Deadline not announced");
  });
});

describe("categories", () => {
  it("maps every type to at most one category", () => {
    const seen = new Set<string>();
    for (const c of CATEGORIES) for (const t of c.types) { expect(seen.has(t)).toBe(false); seen.add(t); }
    expect(categoryOfType("incubator")?.slug).toBe("accelerators");
    expect(categoryOfType("prize")?.slug).toBe("competitions");
    expect(categoryOfType("other")).toBeUndefined();
    expect(categoryBySlug("nope")).toBeUndefined();
  });
});

describe("confirmedFields", () => {
  it("reads the verification checks", () => {
    const c = confirmedFields(["official_source", "application_deadline"]);
    expect(c).toMatchObject({ source: true, deadline: true, amount: false, applyUrl: false });
  });
});

describe("jsonLd", () => {
  it("escapes < so a value can't close the script tag", () => {
    expect(jsonLd({ name: "</script><script>x" })).not.toContain("</script>");
  });
});

describe("directory addresses", () => {
  const name = (c: string) => ({ GH: "Ghana", CI: "Côte d'Ivoire" })[c];
  it("gives single filters their own page", () => {
    expect(directoryHref({ category: "grants" })).toBe("/opportunities/type/grants");
    expect(directoryHref({ country: "CI" }, name)).toBe("/opportunities/country/cote-d-ivoire");
    expect(directoryHref({ country: "GH", q: "agri", page: 2 }, name)).toBe("/opportunities/country/ghana?q=agri&page=2");
  });
  it("uses query strings for combinations", () => {
    expect(directoryHref({ category: "grants", country: "GH" }, name)).toBe("/opportunities?category=grants&country=GH");
    expect(directoryHref({})).toBe("/opportunities");
    expect(directoryHref({ status: "all" })).toBe("/opportunities?status=all");
  });
});
