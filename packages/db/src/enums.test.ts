import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as shared from "@tvn/shared";
import { TestDb } from "./harness";

/**
 * Every Postgres enum in the migrations must have an identical TypeScript enum in
 * @tvn/shared (snake_case type → PascalCase export), in the same order.
 * TypeScript enums for features not migrated yet (billing, tracker…) are allowed to exist.
 */
let db: TestDb;
beforeAll(async () => {
  db = await TestDb.create();
});
afterAll(() => db.close());

const pascal = (s: string) => s.replace(/(^|_)([a-z])/g, (_, __, c: string) => c.toUpperCase());

describe("enums", () => {
  it("match between the database and @tvn/shared", async () => {
    await db.asSystem();
    const { rows } = await db.query<{ name: string; labels: string }>(`
      select t.typname as name, string_agg(e.enumlabel, ',' order by e.enumsortorder) as labels
        from pg_type t join pg_enum e on e.enumtypid = t.oid join pg_namespace n on n.oid = t.typnamespace
       where n.nspname = 'public' group by t.typname order by t.typname`);
    expect(rows.length).toBeGreaterThan(10);

    for (const { name, labels } of rows) {
      const ts = (shared as Record<string, unknown>)[pascal(name)] as { values?: readonly string[] } | undefined;
      expect(ts?.values, `@tvn/shared is missing ${pascal(name)} for SQL enum ${name}`).toBeDefined();
      expect([...ts!.values!], `${name} differs`).toEqual(labels.split(","));
    }
  });
});
