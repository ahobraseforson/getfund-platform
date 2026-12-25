import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SETTING_KEYS, parseSettingInput, resolveSettings } from "./registry";

const migrationsDir = path.join(__dirname, "../../../../supabase/migrations");
const seedSql = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .map((f) => readFileSync(path.join(migrationsDir, f), "utf8"))
  .join("\n");

describe("settings registry", () => {
  it("matches the keys seeded in the migrations", () => {
    const blocks = [...seedSql.matchAll(/insert into public\.app_settings[\s\S]*?;/g)].map((m) => m[0]).join("\n");
    const seeded = [...blocks.matchAll(/^\s*\('([a-z0-9_.]+)',/gm)].map((m) => m[1]);
    expect(new Set(seeded)).toEqual(new Set(SETTING_KEYS));
  });

  it("uses defaults when nothing is stored", () => {
    const { settings, invalid } = resolveSettings([]);
    expect(settings["billing.enabled"]).toBe(false);
    expect(settings["data.stale_after_days"]).toBe(30);
    expect(invalid).toEqual([]);
  });

  it("applies valid stored values and rejects invalid ones", () => {
    const { settings, invalid } = resolveSettings([
      { key: "billing.grace_days", value: 5 },
      { key: "billing.paystack_mode", value: "sandbox" },
      { key: "unknown.key", value: 1 },
    ]);
    expect(settings["billing.grace_days"]).toBe(5);
    expect(settings["billing.paystack_mode"]).toBe("test");
    expect(invalid).toEqual(["billing.paystack_mode"]);
  });

  it("parses form input by type", () => {
    expect(parseSettingInput("billing.enabled", "on")).toMatchObject({ success: true, data: true });
    expect(parseSettingInput("billing.enabled", null)).toMatchObject({ success: true, data: false });
    expect(parseSettingInput("billing.grace_days", "4")).toMatchObject({ success: true, data: 4 });
    expect(parseSettingInput("billing.grace_days", "99").success).toBe(false);
    expect(parseSettingInput("billing.grace_days", "").success).toBe(false);
    expect(parseSettingInput("billing.paystack_mode", "live")).toMatchObject({ success: true, data: "live" });
  });
});
