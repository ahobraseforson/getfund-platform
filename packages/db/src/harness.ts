import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const here = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_DIR = path.resolve(here, "../../../supabase/migrations");

/**
 * The parts of a Supabase database that our migrations rely on:
 * the auth schema, auth.uid(), the API roles and Supabase's default grants.
 * Requests are simulated with SET ROLE + the request.jwt.claim.sub setting, as PostgREST does.
 */
const SUPABASE_SHIM = `
create schema if not exists extensions;
create schema if not exists auth;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema public, auth, extensions to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
}

export type Role = "anon" | "founder" | "editor" | "admin";

export class TestDb {
  private constructor(readonly pg: PGlite) {}

  static async create(): Promise<TestDb> {
    const pg = await PGlite.create({ extensions: { pg_trgm } });
    await pg.exec(SUPABASE_SHIM);
    for (const file of migrationFiles()) {
      try {
        await pg.exec(readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"));
      } catch (e) {
        throw new Error(`Migration ${file} failed: ${(e as Error).message}`);
      }
    }
    return new TestDb(pg);
  }

  /** Create a signed-up user (the profile trigger runs) with the given role. */
  async createUser(email: string, role: Exclude<Role, "anon"> = "founder"): Promise<string> {
    await this.asSystem();
    const { rows } = await this.pg.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
    const id = rows[0]!.id;
    if (role !== "founder") await this.pg.query("update public.profiles set role = $1 where id = $2", [role, id]);
    return id;
  }

  /** Act as the database owner (like the SQL editor / service role). */
  async asSystem(): Promise<void> {
    await this.pg.exec("reset role; select set_config('request.jwt.claim.sub', '', false);");
  }

  /** Act as a signed-out visitor. */
  async asAnon(): Promise<void> {
    await this.pg.exec("reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;");
  }

  /** Act as a signed-in user. */
  async as(userId: string): Promise<void> {
    await this.pg.query("reset role");
    await this.pg.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
    await this.pg.query("set role authenticated");
  }

  query<T = Record<string, unknown>>(sql: string, params?: unknown[]) {
    return this.pg.query<T>(sql, params);
  }

  async one<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T> {
    const { rows } = await this.pg.query<T>(sql, params);
    if (rows.length !== 1) throw new Error(`Expected 1 row, got ${rows.length}: ${sql}`);
    return rows[0]!;
  }

  close() {
    return this.pg.close();
  }
}
