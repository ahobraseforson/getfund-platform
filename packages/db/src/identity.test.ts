import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

/** M3 migration: profiles, roles, settings, audit. */
let db: TestDb;
let founder: string, admin: string;

beforeAll(async () => {
  db = await TestDb.create();
  founder = await db.createUser("founder@example.com");
  admin = await db.createUser("admin@example.com", "admin");
});
afterAll(() => db.close());

describe("profiles", () => {
  it("are created automatically at sign-up", async () => {
    await db.asSystem();
    const p = await db.one<{ role: string; email: string }>("select role, email from profiles where id = $1", [founder]);
    expect(p).toEqual({ role: "founder", email: "founder@example.com" });
  });

  it("are private to their owner", async () => {
    await db.as(founder);
    const { rows } = await db.query("select id from profiles");
    expect(rows.map((r) => r.id)).toEqual([founder]);
    await db.asAnon();
    expect((await db.query("select id from profiles")).rows).toHaveLength(0);
  });

  it("let founders edit their name but not their role", async () => {
    await db.as(founder);
    await db.query("update profiles set full_name = 'Ama' where id = $1", [founder]);
    await expect(db.query("update profiles set role = 'admin' where id = $1", [founder])).rejects.toThrow(/permission denied/);
    await db.asSystem();
    expect(await db.one("select full_name, role from profiles where id = $1", [founder])).toEqual({ full_name: "Ama", role: "founder" });
  });
});

describe("roles", () => {
  it("can only be changed by admins, and changes are audited", async () => {
    await db.as(founder);
    await expect(db.query("select set_user_role($1, 'admin')", [founder])).rejects.toThrow(/Only admins/);

    await db.as(admin);
    await db.query("select set_user_role($1, 'editor')", [founder]);
    await db.asSystem();
    expect((await db.one<{ role: string }>("select role from profiles where id = $1", [founder])).role).toBe("editor");
    const audit = await db.one<{ action: string; diff: unknown }>("select action, diff from audit_logs where entity_id = $1", [founder]);
    expect(audit).toEqual({ action: "role.change", diff: { from: "founder", to: "editor" } });
  });

  it("stop admins demoting themselves", async () => {
    await db.as(admin);
    await expect(db.query("select set_user_role($1, 'founder')", [admin])).rejects.toThrow(/own admin role/);
  });
});

describe("app settings", () => {
  it("expose only public settings to visitors", async () => {
    await db.asAnon();
    const { rows } = await db.query<{ key: string }>("select key from app_settings order by key");
    expect(rows.map((r) => r.key)).toEqual(["billing.enabled", "billing.usd_enabled", "data.closing_soon_days", "signup.turnstile_enabled"]);
  });

  it("can be changed by admins only, with an audit entry", async () => {
    await db.as(founder); // now an editor
    const r = await db.query("update app_settings set value = 'true' where key = 'billing.enabled'");
    expect(r.affectedRows).toBe(0);

    await db.as(admin);
    await db.query("update app_settings set value = '21' where key = 'data.closing_soon_days'");
    await db.asSystem();
    const audit = await db.one<{ diff: unknown }>("select diff from audit_logs where entity_id = 'data.closing_soon_days'");
    expect(audit.diff).toEqual({ from: 14, to: 21 });
  });
});
