import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

/** M5 part 2 migration: AI request log, spend totals, source-change flags, candidate columns. */
let db: TestDb;
let founder: string, editor: string;

beforeAll(async () => {
  db = await TestDb.create();
  founder = await db.createUser("founder@example.com");
  editor = await db.createUser("editor@example.com", "editor");
});
afterAll(() => db.close());

const record = (cost: number, status = "ok") =>
  db.query(`select record_ai_request('extraction', 'claude-opus-5-6', 1000, 200, 0, 0, $1, 900, $2, null)`, [cost, status]);

describe("ai_requests", () => {
  it("records the caller as the user and sums today's spend", async () => {
    await db.as(editor);
    await record(0.25);
    await record(0.5);
    await record(9, "refunded"); // refunds don't count
    await db.as(founder);
    await record(0.1);

    await db.as(editor);
    const spend = await db.one<{ total: string; mine: string }>("select * from ai_spend_today()");
    expect(Number(spend.total)).toBeCloseTo(0.85);
    expect(Number(spend.mine)).toBeCloseTo(0.75);

    await db.asSystem();
    const { rows } = await db.query<{ user_id: string }>("select user_id from ai_requests where status = 'ok' order by id");
    expect(rows.map((r) => r.user_id)).toEqual([editor, editor, founder]);
  });

  it("can't be written directly or read across users", async () => {
    await db.as(founder);
    await expect(db.query("insert into ai_requests (feature, model) values ('extraction', 'x')")).rejects.toThrow();
    const { rows: visible } = await db.query<{ user_id: string }>("select user_id from ai_requests");
    expect(visible.every((r) => r.user_id === founder)).toBe(true);

    await db.as(editor);
    const { rows: staffView } = await db.query("select 1 from ai_requests");
    expect(staffView.length).toBeGreaterThan(1);
  });

  it("is closed to visitors", async () => {
    await db.asAnon();
    await expect(record(0.1)).rejects.toThrow();
    await expect(db.query("select * from ai_spend_today()")).rejects.toThrow();
  });
});

describe("mark_source_changed", () => {
  it("flags listings that use the page, once, and stores the new hash", async () => {
    await db.as(editor);
    const { id: a } = await db.one<{ id: string }>(
      `insert into opportunities (type, title, official_url) values ('grant', 'Fund A', 'https://funder.example/a') returning id`);
    const { id: b } = await db.one<{ id: string }>(
      `insert into opportunities (type, title, official_url) values ('grant', 'Fund B', 'https://other.example/b') returning id`);
    const { id: c } = await db.one<{ id: string }>(
      `insert into opportunities (type, title, official_url) values ('grant', 'Fund C', 'https://other.example/c') returning id`);
    await db.query(`insert into opportunity_sources (opportunity_id, url, content_hash) values ($1, 'https://funder.example/a', 'old')`, [b]);

    const first = await db.one<{ n: number }>(`select mark_source_changed('https://funder.example/a', 'new') as n`);
    expect(first.n).toBe(2);
    const again = await db.one<{ n: number }>(`select mark_source_changed('https://funder.example/a', 'newer') as n`);
    expect(again.n).toBe(0);

    const { rows: flags } = await db.query<{ id: string; flags: string[]; verification_status: string }>(
      `select id, flags::text[] as flags, verification_status from opportunities where id = any($1) order by title`, [[a, b, c]]);
    expect(flags.map((f) => f.flags)).toEqual([["source_changed"], ["source_changed"], []]);
    const hash = await db.one<{ content_hash: string }>(`select content_hash from opportunity_sources where opportunity_id = $1`, [b]);
    expect(hash.content_hash).toBe("newer");
  });

  it("is staff only", async () => {
    await db.as(founder);
    await expect(db.query(`select mark_source_changed('https://funder.example/a', 'x')`)).rejects.toThrow(/editors and admins/);
  });
});

describe("extraction_candidates", () => {
  it("stores page title, truncation and quote checks; founders can't see candidates", async () => {
    await db.as(editor);
    await db.query(
      `insert into extraction_candidates (origin, discovered_url, page_title, input_truncated, extracted, quotes_checked)
       values ('manual', 'https://funder.example/a', 'Fund A', true, '{"title":{"value":"Fund A"}}', '{"title":true}')`);
    const row = await db.one<{ page_title: string; input_truncated: boolean }>("select page_title, input_truncated from extraction_candidates");
    expect(row).toEqual({ page_title: "Fund A", input_truncated: true });

    await db.as(founder);
    expect((await db.query("select 1 from extraction_candidates")).rows).toHaveLength(0);
  });
});
