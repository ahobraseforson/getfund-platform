import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

/** M4 migration: opportunity data, the six checks, the publish gate, expiration and access rules. */
let db: TestDb;
let founder: string, editor: string, admin: string;

const ALL_CHECKS = [
  "official_source", "funding_amount", "application_deadline",
  "eligibility_requirements", "geographic_restrictions", "application_url",
] as const;
const PUBLISH_CHECKS = ["official_source", "application_deadline", "application_url"] as const;

beforeAll(async () => {
  db = await TestDb.create();
  founder = await db.createUser("founder@example.com");
  editor = await db.createUser("editor@example.com", "editor");
  admin = await db.createUser("admin@example.com", "admin");
});
afterAll(() => db.close());

type Opp = {
  id: string; slug: string; verification_status: string; verified_checks: string[]; publish_ready: boolean;
  expiration_status: string; visibility: string; published_at: string | null; last_verified_at: string | null;
};

/** A complete draft listing created by the editor, deadline `days` from now. */
async function draft(title = "Ghana Youth Innovation Grant", days = 60): Promise<string> {
  await db.as(editor);
  const { id } = await db.one<{ id: string }>(
    `insert into opportunities (type, title, official_url, apply_url, apply_path, deadline, amount_max, currency, amount_kind,
                                eligible_country_iso2, eligible_region_codes, stages, sector_slugs)
     values ('grant', $1, 'https://funder.example/grant', 'https://funder.example/apply', 'form',
             now() + make_interval(days => $2), 50000, 'GHS', 'grant', '{GH}', '{ecowas}', '{idea,pre_seed}', '{agritech}')
     returning id`,
    [title, days],
  );
  return id;
}

async function verify(id: string, checks: readonly string[]) {
  await db.as(editor);
  for (const c of checks) await db.query("select verify_opportunity_check($1, $2)", [id, c]);
}

async function get(id: string): Promise<Opp> {
  await db.asSystem();
  // Cast the enum array so PGlite returns a JS array (Supabase's API already does).
  const row = await db.one<Opp & { checks: string[] }>(
    "select *, verified_checks::text[] as checks from opportunities where id = $1", [id]);
  const { checks, ...rest } = row;
  return { ...rest, verified_checks: checks };
}

async function anonCanSee(id: string): Promise<boolean> {
  await db.asAnon();
  return (await db.query("select 1 from opportunities where id = $1", [id])).rows.length === 1;
}

describe("creating listings", () => {
  it("starts hidden and unverified, with a slug from the title", async () => {
    const o = await get(await draft("Tony's Fund 2027: Round #2!"));
    expect(o).toMatchObject({ slug: "tony-s-fund-2027-round-2", verification_status: "unverified", visibility: "hidden", publish_ready: false });
  });

  it("keeps slugs unique", async () => {
    const a = await get(await draft("Same Title"));
    const b = await get(await draft("Same Title"));
    expect(a.slug).toBe("same-title");
    expect(b.slug).toMatch(/^same-title-[a-f0-9]{6}$/);
  });

  it("is staff-only", async () => {
    await db.as(founder);
    await expect(db.query("insert into opportunities (type, title) values ('grant', 'Sneaky listing')")).rejects.toThrow(/row-level security/);
    await db.asAnon();
    await expect(db.query("insert into opportunities (type, title) values ('grant', 'Sneaky listing')")).rejects.toThrow(/row-level security/);
  });

  it("rejects unknown country, region and sector codes", async () => {
    await db.as(editor);
    await expect(db.query("insert into opportunities (type, title, eligible_country_iso2) values ('grant', 'Bad codes', '{GH,XX}')")).rejects.toThrow(/Unknown country code\(s\): XX/);
    await expect(db.query("insert into opportunities (type, title, eligible_region_codes) values ('grant', 'Bad codes', '{mars}')")).rejects.toThrow(/Unknown region/);
    await expect(db.query("insert into opportunities (type, title, sector_slugs) values ('grant', 'Bad codes', '{crypto-moon}')")).rejects.toThrow(/Unknown sector/);
  });
});

describe("verification status", () => {
  it("is partial with some checks and verified with all six", async () => {
    const id = await draft();
    await verify(id, ["official_source", "funding_amount"]);
    expect(await get(id)).toMatchObject({ verification_status: "partially_verified", verified_checks: ["official_source", "funding_amount"] });

    await verify(id, ALL_CHECKS);
    const o = await get(id);
    expect(o.verification_status).toBe("verified");
    expect(o.verified_checks).toHaveLength(6);
    expect(o.last_verified_at).not.toBeNull();
  });

  it("drops a check when its value changes, and logs the change", async () => {
    const id = await draft();
    await verify(id, ALL_CHECKS);

    await db.as(editor);
    await db.query("update opportunities set amount_max = 75000 where id = $1", [id]);
    const o = await get(id);
    expect(o.verification_status).toBe("partially_verified");
    expect(o.verified_checks).not.toContain("funding_amount");
    expect(o.verified_checks).toContain("application_deadline");

    const change = await db.one<{ field: string; old_value: unknown; new_value: unknown; changed_by: string }>(
      "select field, old_value, new_value, changed_by from opportunity_changes where opportunity_id = $1 and field = 'amount_max'", [id]);
    expect(change).toEqual({ field: "amount_max", old_value: 50000, new_value: 75000, changed_by: editor });
  });

  it("drops the eligibility check when a requirement is added", async () => {
    const id = await draft();
    await verify(id, ALL_CHECKS);
    await db.as(editor);
    await db.query(`insert into eligibility_requirements (opportunity_id, kind, value, quote)
                    values ($1, 'entity_required', '"registered company"', 'Applicants must be registered companies.')`, [id]);
    expect((await get(id)).verified_checks).not.toContain("eligibility_requirements");
  });

  it("does not depend on the session time zone", async () => {
    const id = await draft();
    await verify(id, ["application_deadline"]);
    await db.asSystem();
    await db.query("set timezone = 'Pacific/Auckland'");
    await db.query("update opportunities set status_refreshed_at = now() where id = $1", [id]);
    await db.query("reset timezone");
    expect((await get(id)).verified_checks).toContain("application_deadline");
  });

  it("needs re-verification when checks are older than the setting", async () => {
    const id = await draft();
    await verify(id, ALL_CHECKS);
    await db.asSystem();
    await db.query("update opportunity_field_verifications set verified_at = now() - interval '31 days' where opportunity_id = $1", [id]);
    await db.query("select refresh_opportunity_statuses()");
    expect((await get(id)).verification_status).toBe("needs_reverification");
  });

  it("needs re-verification when the source page changed", async () => {
    const id = await draft();
    await verify(id, ALL_CHECKS);
    await db.as(editor);
    await db.query("update opportunities set flags = '{source_changed}' where id = $1", [id]);
    expect((await get(id)).verification_status).toBe("needs_reverification");
  });

  it("cannot be faked by writing status columns directly", async () => {
    const id = await draft();
    await db.as(editor);
    await db.query("update opportunities set verification_status = 'verified', verified_checks = '{official_source}', publish_ready = true where id = $1", [id]);
    expect(await get(id)).toMatchObject({ verification_status: "unverified", verified_checks: [], publish_ready: false });
    await db.as(editor); // get() switched to the owner role
    await expect(db.query(
      "insert into opportunity_field_verifications (opportunity_id, check_kind, value_hash) values ($1, 'official_source', 'x')", [id],
    )).rejects.toThrow(/row-level security/);
  });

  it("is only possible for staff", async () => {
    const id = await draft();
    await db.as(founder);
    await expect(db.query("select verify_opportunity_check($1, 'official_source')", [id])).rejects.toThrow(/Only editors and admins/);
  });

  it("refuses to verify a link that is missing", async () => {
    await db.as(editor);
    const { id } = await db.one<{ id: string }>("insert into opportunities (type, title) values ('grant', 'No links yet') returning id");
    await expect(db.query("select verify_opportunity_check($1, 'official_source')", [id])).rejects.toThrow(/official URL/);
  });

  it("can be withdrawn, with a history entry", async () => {
    const id = await draft();
    await verify(id, ["official_source"]);
    await db.as(editor);
    await db.query("select unverify_opportunity_check($1, 'official_source', 'Wrong page')", [id]);
    expect((await get(id)).verification_status).toBe("unverified");
    await db.asSystem();
    const { rows } = await db.query<{ reason: string }>("select reason from opportunity_changes where opportunity_id = $1 and field = 'check:official_source' order by id", [id]);
    expect(rows.map((r) => r.reason)).toEqual([null, "Wrong page"]);
  });
});

describe("publishing", () => {
  it("is blocked until source, deadline and apply link are confirmed", async () => {
    const id = await draft();
    await verify(id, ["official_source", "funding_amount"]);
    await db.as(editor);
    await expect(db.query("update opportunities set visibility = 'public' where id = $1", [id])).rejects.toThrow(/Cannot publish yet/);

    await verify(id, PUBLISH_CHECKS);
    await db.as(editor);
    await db.query("update opportunities set visibility = 'public' where id = $1", [id]);
    const o = await get(id);
    expect(o).toMatchObject({ visibility: "public", publish_ready: true, verification_status: "partially_verified" });
    expect(o.published_at).not.toBeNull();
    expect(await anonCanSee(id)).toBe(true);
  });

  it("hides a public listing from visitors when a required check breaks", async () => {
    const id = await draft();
    await verify(id, ALL_CHECKS);
    await db.as(editor);
    await db.query("update opportunities set visibility = 'public' where id = $1", [id]);
    expect(await anonCanSee(id)).toBe(true);

    await db.as(editor);
    await db.query("update opportunities set apply_url = 'https://funder.example/new-form' where id = $1", [id]);
    expect(await get(id)).toMatchObject({ visibility: "public", publish_ready: false });
    expect(await anonCanSee(id)).toBe(false);

    await verify(id, ["application_url"]);
    expect(await anonCanSee(id)).toBe(true);
  });

  it("never shows archived listings", async () => {
    const id = await draft();
    await verify(id, ALL_CHECKS);
    await db.as(editor);
    await db.query("update opportunities set visibility = 'public' where id = $1", [id]);
    await db.query("update opportunities set archived_at = now() where id = $1", [id]);
    expect(await get(id)).toMatchObject({ visibility: "hidden", publish_ready: false });
    expect(await anonCanSee(id)).toBe(false);
  });

  it("shows child rows only for listed opportunities", async () => {
    const listed = await draft();
    const hidden = await draft();
    await verify(listed, ALL_CHECKS);
    await db.as(editor);
    await db.query("update opportunities set visibility = 'public' where id = $1", [listed]);
    for (const id of [listed, hidden]) {
      await db.query("insert into opportunity_cycles (opportunity_id, label) values ($1, '2027 cohort')", [id]);
    }
    await db.asAnon();
    const { rows } = await db.query<{ opportunity_id: string }>("select opportunity_id from opportunity_cycles where opportunity_id in ($1, $2)", [listed, hidden]);
    expect(rows.map((r) => r.opportunity_id)).toEqual([listed]);
  });
});

describe("expiration", () => {
  it("follows the deadline and the closing-soon setting", async () => {
    expect((await get(await draft("Far", 60))).expiration_status).toBe("open");
    expect((await get(await draft("Soon", 10))).expiration_status).toBe("closing_soon");
    expect((await get(await draft("Past", -1))).expiration_status).toBe("expired");
  });

  it("covers rolling, closed and unknown windows", async () => {
    await db.asSystem();
    const cases = await db.query<{ s: string }>(`select compute_expiration_status(d, r, w::window_status, 14)::text s from (values
      (null::timestamptz, true,  'unknown'), (null, false, 'rolling'), (null, false, 'unknown'),
      (now() + interval '90 days', false, 'closed'), (null, false, 'upcoming')) v(d, r, w)`);
    expect(cases.rows.map((r) => r.s)).toEqual(["open", "open", "unknown", "expired", "unknown"]);
  });

  it("is refreshed by the daily job", async () => {
    const id = await draft("Ticking", 20);
    expect((await get(id)).expiration_status).toBe("open");
    await db.asSystem();
    await db.query("update opportunities set deadline = now() + interval '3 days' where id = $1", [id]);
    expect((await get(id)).expiration_status).toBe("closing_soon");
  });

  it("refresh is not callable by signed-in users", async () => {
    await db.as(admin);
    await expect(db.query("select refresh_opportunity_statuses()")).rejects.toThrow(/permission denied/);
  });
});

describe("history", () => {
  it("does not record system-only updates", async () => {
    const id = await draft();
    await db.asSystem();
    await db.query("select refresh_opportunity_statuses()");
    const { rows } = await db.query("select field from opportunity_changes where opportunity_id = $1 and field not like 'check:%'", [id]);
    expect(rows).toHaveLength(0);
  });

  it("is visible to staff only", async () => {
    const id = await draft();
    await db.as(editor);
    await db.query("update opportunities set title = 'Renamed grant' where id = $1", [id]);
    expect((await db.query("select 1 from opportunity_changes where opportunity_id = $1", [id])).rows.length).toBeGreaterThan(0);
    await db.as(founder);
    expect((await db.query("select 1 from opportunity_changes")).rows).toHaveLength(0);
  });
});

describe("reports", () => {
  let listed: string, hidden: string;
  beforeEach(async () => {
    listed = await draft();
    hidden = await draft();
    await verify(listed, PUBLISH_CHECKS);
    await db.as(editor);
    await db.query("update opportunities set visibility = 'public' where id = $1", [listed]);
  });

  it("can be filed by anyone for a listed opportunity", async () => {
    await db.asAnon();
    await db.query("insert into opportunity_reports (opportunity_id, message) values ($1, 'The deadline has moved.')", [listed]);
    await db.as(founder);
    await db.query("insert into opportunity_reports (opportunity_id, message) values ($1, 'Link is broken.')", [listed]);
    await expect(db.query("insert into opportunity_reports (opportunity_id, message) values ($1, 'Hidden one')", [hidden])).rejects.toThrow(/row-level security/);
  });

  it("cannot be read or pre-resolved by reporters", async () => {
    await db.as(founder);
    await expect(db.query("insert into opportunity_reports (opportunity_id, message, status) values ($1, 'Closed already', 'resolved')", [listed])).rejects.toThrow(/row-level security/);
    await expect(db.query("insert into opportunity_reports (opportunity_id, message, reporter_id) values ($1, 'Pretend to be someone', $2)", [listed, editor])).rejects.toThrow(/row-level security/);
    expect((await db.query("select 1 from opportunity_reports")).rows).toHaveLength(0);
    await db.as(editor);
    expect((await db.query("select 1 from opportunity_reports")).rows.length).toBeGreaterThan(0);
  });
});

describe("access", () => {
  it("keeps ingestion tables and verification records away from founders", async () => {
    await db.as(admin);
    await db.query("insert into sources (name, url) values ('Funder site', 'https://funder.example')");
    await db.as(founder);
    for (const t of ["sources", "source_snapshots", "extraction_candidates", "opportunity_field_verifications"]) {
      expect((await db.query(`select 1 from ${t}`)).rows, t).toHaveLength(0);
    }
  });

  it("lets only admins delete listings", async () => {
    const id = await draft();
    await db.as(editor);
    expect((await db.query("delete from opportunities where id = $1", [id])).affectedRows).toBe(0);
    await db.as(admin);
    expect((await db.query("delete from opportunities where id = $1", [id])).affectedRows).toBe(1);
  });

  it("serves reference data to everyone, with Ghana as the launch market", async () => {
    await db.asAnon();
    const { n } = await db.one<{ n: number }>("select count(*)::int n from countries where 'africa' = any(region_codes)");
    expect(n).toBe(54);
    expect(await db.one("select iso2, currency from countries where is_launch_market")).toEqual({ iso2: "GH", currency: "GHS" });
    await expect(db.query("insert into sectors (slug, name) values ('x', 'X')")).rejects.toThrow(/row-level security|permission/);
  });
});
