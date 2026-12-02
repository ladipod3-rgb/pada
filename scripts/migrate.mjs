/** Applies pending SQL migrations. Runs before every Vercel build, and is a no-op in demo mode. */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// Migrations want a direct connection; Neon exposes one alongside the pooled URL.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!process.env.DATABASE_URL || !url) {
  console.log("DATABASE_URL is not set: skipping migrations, the app will run in demo mode.");
} else {
  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    console.log("Database is up to date.");
  } finally {
    await client.end();
  }
}
