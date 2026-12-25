import { describe, expect, it } from "vitest";
import { betaStandardSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/beta/standard-schema";
import { checkPublicUrl, isPrivateAddress } from "./url-guard";
import { isAllowedByRobots } from "./robots";
import { decodeEntities, htmlToText, normalizeForMatch } from "./html-text";
import {
  checkQuotes, estimateCostUsd, ExtractionSchema, extractionToFormDefaults, parseCandidateRequirements,
  toLocalDateTime, type Extraction,
} from "./extraction";

describe("checkPublicUrl", () => {
  it.each([
    "https://www.tonyelumelufoundation.org/apply",
    "http://example.com/a?b=1",
    "https://grants.gov.gh:443/x",
  ])("accepts %s", (u) => expect(checkPublicUrl(u).ok).toBe(true));

  it.each([
    ["ftp://example.com/", "Only http"],
    ["javascript:alert(1)", "Only http"],
    ["https://user:pw@example.com/", "username"],
    ["http://localhost/", "not a public"],
    ["http://127.0.0.1/", "not a public"],
    ["http://2130706433/", "not a public"], // decimal form of 127.0.0.1
    ["http://0x7f.1/", "not a public"],
    ["http://10.1.2.3/", "not a public"],
    ["http://169.254.169.254/latest/meta-data/", "not a public"], // cloud metadata
    ["http://[::1]/", "not a public"],
    ["http://[::ffff:192.168.0.1]/", "not a public"],
    ["http://intranet/", "not a public"],
    ["http://printer.local/", "not a public"],
    ["https://example.com:8443/", "standard web ports"],
    ["not a url", "full link"],
  ])("rejects %s", (u, reason) => {
    const r = checkPublicUrl(u);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain(reason);
  });

  it("drops the #fragment", () => {
    const r = checkPublicUrl("https://example.com/a#apply");
    expect(r.ok && r.url.href).toBe("https://example.com/a");
  });
});

describe("isPrivateAddress", () => {
  it.each(["10.0.0.1", "172.16.5.4", "172.31.255.255", "192.168.1.1", "127.0.0.1", "0.0.0.0", "100.64.0.1", "169.254.1.1", "224.0.0.1",
    "::1", "::", "fc00::1", "fd12:3456::1", "fe80::1", "::ffff:10.0.0.1", "::ffff:7f00:1"])("blocks %s", (ip) => {
    expect(isPrivateAddress(ip)).toBe(true);
  });
  it.each(["8.8.8.8", "41.66.1.1", "172.32.0.1", "196.216.2.1", "2001:4860:4860::8888"])("allows %s", (ip) => {
    expect(isPrivateAddress(ip)).toBe(false);
  });
});

describe("isAllowedByRobots", () => {
  const txt = `
# comment
User-agent: *
Disallow: /private/
Allow: /private/public-page
Disallow: /*.pdf$

User-agent: BadBot
Disallow: /
`;
  it("follows the * group", () => {
    expect(isAllowedByRobots(txt, "/programs/2027")).toBe(true);
    expect(isAllowedByRobots(txt, "/private/x")).toBe(false);
    expect(isAllowedByRobots(txt, "/private/public-page")).toBe(true); // longer Allow wins
    expect(isAllowedByRobots(txt, "/files/call.pdf")).toBe(false);
    expect(isAllowedByRobots(txt, "/files/call.pdf?x")).toBe(true); // $ anchors the end
  });
  it("uses our own group when there is one", () => {
    const ours = "User-agent: *\nDisallow:\n\nUser-agent: TheVentureNetworkBot\nDisallow: /";
    expect(isAllowedByRobots(ours, "/anything")).toBe(false);
  });
  it("treats an empty file or empty Disallow as allow-all", () => {
    expect(isAllowedByRobots("", "/x")).toBe(true);
    expect(isAllowedByRobots("User-agent: *\nDisallow:", "/x")).toBe(true);
  });
});

describe("htmlToText", () => {
  const html = `<!doctype html><html><head><title>Call for Applications &amp; More</title><style>p{color:red}</style>
    <script>alert("x")</script></head><body><nav>Menu</nav>
    <h1>Fund&nbsp;2027</h1><p>Deadline: <strong>31 March 2027</strong>, 23:59 WAT.</p>
    <ul><li>Ghana</li><li>Nigeria</li></ul>
    <p>Apply <a href="/apply?x=1&amp;y=2">here</a> or <a href="#top">top</a>.</p>
    <table><tr><td>Amount</td><td>$5,000</td></tr></table><!-- hidden --></body></html>`;
  const { title, text } = htmlToText(html, "https://fund.example.org/call");

  it("keeps the title and readable lines", () => {
    expect(title).toBe("Call for Applications & More");
    expect(text).toContain("Fund 2027");
    expect(text).toContain("Deadline: 31 March 2027 , 23:59 WAT.");
    expect(text.split("\n")).toEqual(expect.arrayContaining(["Ghana", "Nigeria"]));
  });
  it("drops scripts, styles and comments", () => {
    expect(text).not.toMatch(/alert|color:red|hidden/);
  });
  it("keeps absolute link targets but not #anchors", () => {
    expect(text).toContain("here <https://fund.example.org/apply?x=1&y=2>");
    expect(text).not.toContain("#top");
  });
  it("puts table cells on one line", () => {
    expect(text).toContain("Amount | $5,000");
  });
  it("decodes numeric entities", () => {
    expect(decodeEntities("&#8364;5 &#x2013; ok")).toBe("€5 – ok");
  });
});

// A complete extraction for the mapping tests.
const f = <T,>(value: T, quote = "") => ({ value, quote, confidence: "high" as const });
const sample: Extraction = {
  is_funding_opportunity: true,
  title: f("Ghana Startup Fund 2027", "Ghana Startup Fund 2027"),
  organization_name: f("Ghana Enterprises Agency"),
  type: f("grant"),
  summary: f("Grants for early-stage Ghanaian startups.", "non-dilutive grants"),
  official_url: f("https://gea.gov.gh/fund"),
  apply_url: f("not a link"),
  apply_path: f("form"),
  window_status: f("unknown"),
  is_rolling: f("no"),
  opens_at: f("2027-01-15"),
  deadline: f("2027-03-31T17:00", "Deadline: 31 March 2027, 5pm"),
  deadline_timezone: f("Africa/Accra"),
  amount_min: f("5,000"),
  amount_max: f("50000"),
  currency: f("ghs"),
  amount_kind: f("grant"),
  amount_note: f(""),
  equity_percent: f(""),
  fee: f("no"),
  format: f("in_person"),
  city: f("Accra"),
  country_iso2: f("gh"),
  eligible_countries: f(["gh", "XX"]),
  eligible_regions: f(["west_africa"]),
  stages: f(["idea", "pre_seed", "idea"]),
  sectors: f(["Agritech", "space-mining"]),
  requirements: [
    { kind: "country", text: "Registered in Ghana", quote: "registered in Ghana", is_hard: true },
    { kind: "other", text: "", quote: "", is_hard: false },
  ],
  possibly_expired: false,
  missing_fields: [],
  notes_for_editor: "",
};

describe("ExtractionSchema", () => {
  it("accepts a full extraction", () => {
    expect(ExtractionSchema.safeParse(sample).success).toBe(true);
  });
  it("produces a JSON schema the API accepts (objects closed, no nullable keyword)", () => {
    const format = betaStandardSchemaOutputFormat(ExtractionSchema);
    const json = JSON.stringify(format);
    expect(json).toContain('"additionalProperties":false');
    expect(json).not.toContain('"nullable"');
    expect(json).not.toMatch(/"(minLength|maxLength|minimum|maximum)"/);
  });
});

describe("checkQuotes", () => {
  const page = "Ghana Startup Fund 2027\nWe offer non‑dilutive grants to startups.\nDeadline: 31 March 2027, 5pm\nApplicants must be Registered in Ghana <https://gea.gov.gh>.";
  it("marks quotes found word for word (ignoring case, spacing and curly quotes)", () => {
    const r = checkQuotes(sample, page.replace("non‑dilutive", "non-dilutive"));
    expect(r.title).toBe(true);
    expect(r.deadline).toBe(true);
    expect(r.summary).toBe(true);
    expect(r["requirements.0"]).toBe(true);
  });
  it("flags invented quotes", () => {
    const fake = { ...sample, amount_max: f("50000", "up to GHS 50,000 per startup") };
    expect(checkQuotes(fake, page).amount_max).toBe(false);
  });
  it("skips fields without a quote", () => {
    expect(checkQuotes(sample, page)).not.toHaveProperty("city");
  });
});

describe("extractionToFormDefaults", () => {
  const ref = { countries: ["GH", "NG"], regions: ["west_africa"], sectors: ["agritech"], currencies: ["GHS", "USD"] };
  const d = extractionToFormDefaults(sample, ref, [{ id: "11111111-1111-1111-1111-111111111111", name: "ghana enterprises agency" }]);

  it("matches a known organisation case-insensitively", () => {
    expect(d.organization_id).toBe("11111111-1111-1111-1111-111111111111");
    expect(d.organization_name).toBeUndefined();
  });
  it("keeps only valid links, codes and numbers", () => {
    expect(d.official_url).toBe("https://gea.gov.gh/fund");
    expect(d.apply_url).toBeNull();
    expect(d.currency).toBe("GHS");
    expect(d.country_iso2).toBe("GH");
    expect(d.eligible_country_iso2).toEqual(["GH"]);
    expect(d.sector_slugs).toEqual(["agritech"]);
    expect(d.stages).toEqual(["idea", "pre_seed"]);
    expect(d.amount_min).toBe("5000");
    expect(d.equity_percent).toBe("");
    expect(d.equity_stated).toBe(false);
  });
  it("turns dates into datetime-local values", () => {
    expect(d.opens_local).toBe("2027-01-15T00:00");
    expect(d.deadline_local).toBe("2027-03-31T17:00");
    expect(d.deadline_tz).toBe("Africa/Accra");
    expect(toLocalDateTime("March 2027", true)).toBe("");
    expect(toLocalDateTime("2027-03-31", true)).toBe("2027-03-31T23:59");
  });
  it("uses a new organisation name when unknown", () => {
    const d2 = extractionToFormDefaults(sample, ref, []);
    expect(d2.organization_id).toBeNull();
    expect(d2.organization_name).toBe("Ghana Enterprises Agency");
  });
});

describe("parseCandidateRequirements", () => {
  it("keeps valid requirements and drops empty ones", () => {
    expect(parseCandidateRequirements(sample)).toEqual([
      { kind: "country", value: "Registered in Ghana", quote: "registered in Ghana", is_hard: true },
    ]);
    expect(parseCandidateRequirements({ requirements: "nope" })).toEqual([]);
    expect(parseCandidateRequirements(null)).toEqual([]);
  });
});

describe("estimateCostUsd", () => {
  it("prices Opus 5.6 tokens", () => {
    expect(estimateCostUsd("claude-opus-5-6", { input_tokens: 1_000_000, output_tokens: 0 })).toBe(4);
    expect(estimateCostUsd("claude-opus-5-6", { input_tokens: 20_000, output_tokens: 3_000, cache_read_input_tokens: 1_000 })).toBeCloseTo(0.1402, 4);
  });
  it("normalizes text for matching", () => {
    expect(normalizeForMatch("  “Hello”  — World ")).toBe('"hello" - world');
  });
});
