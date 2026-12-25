import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

/** M8 part 1 migration: startups and startup_facts. */
let db: TestDb;
let ama: string, kofi: string, editor: string;

beforeAll(async () => {
  db = await TestDb.create();
  ama = await db.createUser("ama@example.com");
  kofi = await db.createUser("kofi@example.com");
  editor = await db.createUser("editor@example.com", "editor");
});
afterAll(() => db.close());

describe("startups", () => {
  let amaStartup: string;

  it("lets a founder create their own startup", async () => {
    await db.as(ama);
    const s = await db.one<{ id: string; owner_id: string; profile_version: number }>(
      "insert into startups (name, stage, country_iso2, sector_slugs, needs) values ('Kofi Agro', 'pre_seed', 'GH', '{agritech}', '{grant}') returning id, owner_id, profile_version");
    expect(s.owner_id).toBe(ama);
    expect(s.profile_version).toBe(1);
    amaStartup = s.id;
  });

  it("allows only one startup per account", async () => {
    await db.as(ama);
    await expect(db.query("insert into startups (name) values ('Second')")).rejects.toThrow();
  });

  it("keeps startups private to their owner and staff", async () => {
    await db.as(kofi);
    expect((await db.query("select id from startups")).rows).toHaveLength(0);
    await expect(db.query("update startups set name = 'Hijack' where id = $1 returning id", [amaStartup])).resolves.toMatchObject({ rows: [] });
    await db.asAnon();
    await expect(db.query("select id from startups")).rejects.toThrow();
    await db.as(editor);
    expect((await db.query("select id from startups")).rows).toHaveLength(1);
  });

  it("stops anyone creating a startup for someone else", async () => {
    await db.as(kofi);
    await expect(db.query("insert into startups (owner_id, name) values ($1, 'Fake')", [ama])).rejects.toThrow();
  });

  it("rejects unknown sectors, traits and needs", async () => {
    await db.as(kofi);
    await expect(db.query("insert into startups (sector_slugs) values ('{crypto_moon}')")).rejects.toThrow(/Unknown sector/);
    await expect(db.query("insert into startups (founder_traits) values ('{rich}')")).rejects.toThrow();
    await expect(db.query("insert into startups (needs) values ('{yacht}')")).rejects.toThrow();
  });

  it("bumps profile_version only when matching fields change, and never moves ownership", async () => {
    await db.as(ama);
    let s = await db.one<{ profile_version: number }>("update startups set one_liner = 'Farm credit' where id = $1 returning profile_version", [amaStartup]);
    expect(s.profile_version).toBe(1);
    s = await db.one<{ profile_version: number }>("update startups set stage = 'seed' where id = $1 returning profile_version", [amaStartup]);
    expect(s.profile_version).toBe(2);
    await expect(db.query("update startups set owner_id = $2 where id = $1", [amaStartup, kofi])).rejects.toThrow();
  });
});

describe("startup_facts", () => {
  it("belong to the startup owner only", async () => {
    await db.as(ama);
    const { id } = await db.one<{ id: string }>("select id from startups");
    await db.query("insert into startup_facts (startup_id, category, key, value) values ($1, 'basics', 'name', 'Kofi Agro')", [id]);
    await db.as(kofi);
    expect((await db.query("select id from startup_facts")).rows).toHaveLength(0);
    await expect(db.query("insert into startup_facts (startup_id, category, key, value) values ($1, 'basics', 'x', 'y')", [id])).rejects.toThrow();
    await db.as(ama);
    await expect(db.query("insert into startup_facts (startup_id, category, key, value) values ($1, 'basics', 'Bad Key', 'y')", [id])).rejects.toThrow();
  });
});
