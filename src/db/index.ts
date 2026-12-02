import "server-only";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * No DATABASE_URL means demo mode: an embedded Postgres (PGlite) with sample reports.
 * Same SQL, same migrations, so nothing behaves differently once a real database is attached.
 */
export const isDemo = !process.env.DATABASE_URL;

async function connectPostgres(url: string): Promise<Db> {
  const [{ default: postgres }, { drizzle }] = await Promise.all([
    import("postgres"),
    import("drizzle-orm/postgres-js"),
  ]);
  // `prepare: false` keeps us compatible with transaction poolers (Neon, Supabase).
  const client = postgres(url, { max: 5, idle_timeout: 20, prepare: false });
  return drizzle(client, { schema }) as unknown as Db;
}

async function connectDemo(): Promise<Db> {
  const [{ PGlite }, { drizzle }, { migrate }, { seedDemo }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
    import("./seed"),
  ]);
  const client = await PGlite.create();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  await seedDemo(db as unknown as Db);
  return db as unknown as Db;
}

// Survives hot reloads in development, where modules are re-evaluated on every edit.
const store = globalThis as typeof globalThis & { __padaDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__padaDb ??= (
    process.env.DATABASE_URL ? connectPostgres(process.env.DATABASE_URL) : connectDemo()
  ).catch((error) => {
    // A failed connection must not poison every later request.
    store.__padaDb = undefined;
    throw error;
  });
  return store.__padaDb;
}
