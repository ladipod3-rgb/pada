import "server-only";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

export async function clientIp() {
  const list = await headers();
  return list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/**
 * Fixed-window counter in Postgres. One atomic upsert, so it holds across serverless
 * instances without needing Redis. Returns false once the limit is passed.
 */
export async function allow(key: string, limit: number, windowMinutes: number) {
  const db = await getDb();
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMinutes * 60_000);

  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });

  // Cheap housekeeping on a small share of calls instead of a cron job.
  if (Math.random() < 0.02) await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));

  return row.count <= limit;
}
