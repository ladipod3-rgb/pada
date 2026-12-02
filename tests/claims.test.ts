import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db";
import { claims, items, users } from "@/db/schema";
import { verifyPassword } from "@/server/password";
import { createClaim, decideClaim, deleteItem, markReturned } from "@/server/actions/items";
import { getClaimsForOwner, listItems, parseFilters } from "@/server/queries";

/** Runs the real actions and SQL against the embedded Postgres. Only "who is asking" is faked. */
const session = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/server/session", () => ({
  getUser: async () => session.user,
  requireUser: async () => {
    if (!session.user) throw new Error("signed out");
    return session.user;
  },
}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));

const people: Record<"owner" | "ada" | "bayo", { id: string }> = {
  owner: { id: "" },
  ada: { id: "" },
  bayo: { id: "" },
};
const ITEM = "pd-test1";

const as = (name: keyof typeof people) => {
  session.user = people[name];
};
const reply = async (name: keyof typeof people, message = "It has a red sticker") => {
  as(name);
  const form = new FormData();
  form.set("message", message);
  return createClaim(ITEM, {}, form);
};
const claimOf = async (name: keyof typeof people) => {
  const db = await getDb();
  const rows = await db.select().from(claims).where(eq(claims.itemId, ITEM));
  return rows.find((row) => row.userId === people[name].id);
};

beforeAll(async () => {
  const db = await getDb();
  for (const name of Object.keys(people) as (keyof typeof people)[]) {
    const [row] = await db
      .insert(users)
      .values({
        name,
        email: `${name}@test.example`,
        phone: "+2348030000000",
        passwordHash: "disabled",
      })
      .returning({ id: users.id });
    people[name] = row;
  }
});

beforeEach(async () => {
  const db = await getDb();
  await db.delete(items).where(eq(items.id, ITEM));
  await db.insert(items).values({
    id: ITEM,
    userId: people.owner.id,
    type: "found",
    category: "bag",
    title: "100% cotton tote",
    description: "Found on a bench",
    place: "library",
    occurredOn: "2026-01-10",
    heldAt: "Front desk",
    question: "What is stuck on it?",
  });
});

describe("claims", () => {
  it("hides a claimant's phone until the owner accepts them", async () => {
    await reply("ada");
    let [seen] = await getClaimsForOwner(ITEM, people.owner.id);
    expect(seen).toMatchObject({ status: "pending", phone: null });

    as("owner");
    await decideClaim(seen.id, "approved");
    [seen] = await getClaimsForOwner(ITEM, people.owner.id);
    expect(seen).toMatchObject({ status: "approved", phone: "+2348030000000" });
  });

  it("shows claims to nobody but the owner", async () => {
    await reply("ada");
    expect(await getClaimsForOwner(ITEM, people.bayo.id)).toEqual([]);
  });

  it("lets nobody approve their own claim on someone else's item", async () => {
    await reply("ada");
    await decideClaim((await claimOf("ada"))!.id, "approved");
    expect((await claimOf("ada"))?.status).toBe("pending");
  });

  it("accepts one person at a time, and can be undone", async () => {
    await reply("ada");
    await reply("bayo");
    as("owner");
    await decideClaim((await claimOf("ada"))!.id, "approved");
    await decideClaim((await claimOf("bayo"))!.id, "approved");
    expect((await claimOf("bayo"))?.status).toBe("pending");

    await decideClaim((await claimOf("ada"))!.id, "declined");
    await decideClaim((await claimOf("bayo"))!.id, "approved");
    expect((await claimOf("bayo"))?.status).toBe("approved");
  });

  it("refuses the owner, repeat replies and closed reports", async () => {
    expect((await reply("owner")).errors?.form).toBeDefined();
    await reply("ada", "First answer");
    await reply("ada", "Second guess");
    expect((await claimOf("ada"))?.message).toBe("First answer");

    as("owner");
    await markReturned(ITEM);
    expect((await claimOf("ada"))?.status).toBe("declined");
    expect((await reply("bayo")).errors?.form).toBeDefined();
  });

  it("only lets the owner delete or close a report", async () => {
    as("ada");
    await markReturned(ITEM);
    await deleteItem(ITEM);
    const db = await getDb();
    const [item] = await db.select().from(items).where(eq(items.id, ITEM));
    expect(item?.status).toBe("open");
  });
});

describe("search", () => {
  const search = async (params: Record<string, string>) =>
    (await listItems(parseFilters(params))).items.map((item) => item.id);

  it("treats % as text and not as a wildcard", async () => {
    expect(await search({ q: "cotton%" })).toEqual([]);
    expect(await search({ q: "100% cotton" })).toEqual([ITEM]);
  });
  it("does not treat punctuation as every place on campus", async () => {
    expect(await search({ q: "?!" })).toEqual([]);
  });
  it("finds reports by place nickname and by code", async () => {
    expect(await search({ q: "HOL" })).toContain(ITEM);
    expect(await search({ q: ITEM.toUpperCase() })).toEqual([ITEM]);
  });
  it("ignores nonsense filters", () => {
    expect(
      parseFilters({ view: "x", category: "toString", kind: "constructor", page: "-4" }),
    ).toEqual({
      view: "all",
      category: undefined,
      place: undefined,
      kind: undefined,
      q: undefined,
      page: 1,
    });
  });
  it("never returns private fields in a listing", async () => {
    const { items: rows } = await listItems(parseFilters({ q: ITEM }));
    expect(rows[0]).not.toHaveProperty("heldAt");
    expect(rows[0]).not.toHaveProperty("userId");
  });
});

describe("passwords", () => {
  it("rejects missing and disabled accounts", async () => {
    expect(await verifyPassword("anything", undefined)).toBe(false);
    expect(await verifyPassword("disabled", "disabled")).toBe(false);
  });
});
