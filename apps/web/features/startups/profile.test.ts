import { describe, expect, it } from "vitest";
import { ProfileSchema, draftToInput, firstMissingStep, normalizeWebsite, profileFacts, progress } from "./profile";

const full = {
  website: "acme.com",
  name: "Acme",
  stage: "seed",
  country_iso2: "GH",
  is_incorporated: true,
  founder_count: 2,
  sector_slugs: ["agritech", "agritech"],
  needs: ["grant"],
} as const;

describe("normalizeWebsite", () => {
  it("adds https and tidies the address", () => {
    expect(normalizeWebsite("Acme.com/")).toBe("https://acme.com");
    expect(normalizeWebsite("http://www.acme.com/about/")).toBe("https://www.acme.com/about");
    expect(normalizeWebsite("  ")).toBeNull();
  });
  it("rejects things that aren't web addresses", () => {
    expect(() => normalizeWebsite("not a site")).toThrow();
    expect(() => normalizeWebsite("localhost")).toThrow();
  });
});

describe("ProfileSchema", () => {
  it("accepts a full profile and cleans it up", () => {
    const p = ProfileSchema.parse(full);
    expect(p.website).toBe("https://acme.com");
    expect(p.registration_country).toBe("GH"); // defaults to the home country
    expect(p.sector_slugs).toEqual(["agritech"]); // duplicates removed
    expect(p.founder_traits).toEqual([]);
  });
  it("drops the registration country when not incorporated", () => {
    expect(ProfileSchema.parse({ ...full, is_incorporated: false, registration_country: "NG" }).registration_country).toBeNull();
  });
  it("explains what's missing in plain words", () => {
    const r = ProfileSchema.safeParse({ ...full, sector_slugs: [] });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Pick at least one sector.");
    expect(ProfileSchema.safeParse({ ...full, needs: ["yacht"] }).success).toBe(false);
    expect(ProfileSchema.safeParse({ ...full, website: "nope" }).success).toBe(false);
    expect(ProfileSchema.safeParse({ ...full, sector_slugs: ["a", "b", "c", "d", "e", "f"] }).success).toBe(false);
  });
});

describe("onboarding steps", () => {
  it("asks only what's missing", () => {
    expect(firstMissingStep({})).toBe("start");
    expect(firstMissingStep({ website: "https://acme.com" })).toBe("name");
    expect(firstMissingStep({ no_website: true, idea_text: "" })).toBe("start");
    expect(firstMissingStep({ website: "https://acme.com", name: "Acme", stage: "idea", country_iso2: "GH" })).toBe("company");
    expect(firstMissingStep({ ...full, website: "https://acme.com", sector_slugs: ["agritech"], needs: ["grant"] })).toBe("review");
  });
  it("tracks progress over the required steps", () => {
    expect(progress({})).toBe(0);
    expect(progress({ ...full, sector_slugs: ["agritech"], needs: ["grant"] })).toBe(100);
  });
  it("turns a draft into input the schema accepts", () => {
    const input = draftToInput({ ...full, sector_slugs: ["agritech"], needs: ["grant"], no_website: true, idea_text: "Farm credit" });
    expect(input.website).toBeNull();
    expect(ProfileSchema.safeParse(input).success).toBe(true);
  });
});

describe("profileFacts", () => {
  it("records the founder's own answers with readable names", () => {
    const facts = profileFacts(ProfileSchema.parse({ ...full, city: "Accra" }), {
      country: (c) => ({ GH: "Ghana" })[c] ?? c,
      sector: (s) => ({ agritech: "Agritech" })[s] ?? s,
    });
    const byKey = Object.fromEntries(facts.map((f) => [f.key, f.value]));
    expect(byKey).toMatchObject({ name: "Acme", based_in: "Accra, Ghana", incorporated: "Yes, registered in Ghana", sectors: "Agritech", website: "https://acme.com" });
    expect(new Set(facts.map((f) => f.key)).size).toBe(facts.length);
  });
});
