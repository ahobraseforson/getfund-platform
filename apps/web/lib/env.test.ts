import { describe, expect, it } from "vitest";
import { isSupabaseConfigured, parseClientEnv } from "./env";

describe("client env", () => {
  it("defaults the site URL and treats integrations as optional", () => {
    const env = parseClientEnv({});
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(isSupabaseConfigured(env)).toBe(false);
  });

  it("reports Supabase as configured only when URL and key are both set", () => {
    const env = parseClientEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
    });
    expect(isSupabaseConfigured(env)).toBe(true);
  });

  it("treats blank values from an unfilled .env file as not set", () => {
    const env = parseClientEnv({
      NEXT_PUBLIC_SITE_URL: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "  ",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
    });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(isSupabaseConfigured(env)).toBe(false);
  });

  it("rejects a malformed Supabase URL", () => {
    expect(() => parseClientEnv({ NEXT_PUBLIC_SUPABASE_URL: "not-a-url" })).toThrow();
  });
});
