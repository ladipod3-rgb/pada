import "server-only";
import { and, count, desc, eq, gte, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { CATEGORY_KEYS, type Category } from "@/data/categories";
import { PLACES, PLACE_KINDS, searchPlaces, type PlaceKind } from "@/data/places";
import { getDb } from "@/db";
import { claims, items, users, type Item } from "@/db/schema";
import { addDays, campusDate } from "@/lib/dates";
import { rankMatches } from "@/lib/matching";

export const PAGE_SIZE = 12;

/** What anyone may see. Contact details and where an item is being kept are not in here. */
const publicColumns = {
  id: items.id,
  type: items.type,
  status: items.status,
  category: items.category,
  title: items.title,
  description: items.description,
  place: items.place,
  placeDetail: items.placeDetail,
  occurredOn: items.occurredOn,
  imageId: items.imageId,
  createdAt: items.createdAt,
};

export type PublicItem = Pick<Item, keyof typeof publicColumns>;

export type ItemFilters = {
  view: "all" | "lost" | "found" | "returned";
  category?: Category;
  place?: string;
  kind?: PlaceKind;
  q?: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

/** The URL is user input. Anything unrecognised falls back to "no filter". */
export function parseFilters(params: RawParams): ItemFilters {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
  };
  const view = one("view");
  const category = one("category");
  const place = one("place");
  const kind = one("kind");
  return {
    view: view === "lost" || view === "found" || view === "returned" ? view : "all",
    category: CATEGORY_KEYS.find((key) => key === category),
    place: PLACES.find((entry) => entry.slug === place)?.slug,
    kind: kind && Object.hasOwn(PLACE_KINDS, kind) ? (kind as PlaceKind) : undefined,
    q: one("q")?.slice(0, 80),
    page: Math.min(500, Math.max(1, Number.parseInt(one("page") ?? "1", 10) || 1)),
  };
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

function searchCondition(q: string): SQL | undefined {
  // Every word must appear somewhere, and "moremi" or "SUB" should find things lost there.
  const perWord = q
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
    .map((word) => {
      const like = `%${escapeLike(word)}%`;
      const places = word.length > 1 ? searchPlaces(word).map((place) => place.slug) : [];
      return or(
        ilike(items.title, like),
        ilike(items.description, like),
        ilike(items.placeDetail, like),
        eq(items.id, word.toLowerCase()),
        places.length ? inArray(items.place, places) : undefined,
      );
    });
  const wholePhrase = searchPlaces(q).map((place) => place.slug);
  return or(and(...perWord), wholePhrase.length ? inArray(items.place, wholePhrase) : undefined);
}

function whereFor(filters: Omit<ItemFilters, "page">) {
  const { view, category, place, kind, q } = filters;
  return and(
    eq(items.status, view === "returned" ? "returned" : "open"),
    view === "lost" || view === "found" ? eq(items.type, view) : undefined,
    category ? eq(items.category, category) : undefined,
    place ? eq(items.place, place) : undefined,
    kind
      ? inArray(
          items.place,
          PLACES.filter((entry) => entry.kind === kind).map((entry) => entry.slug),
        )
      : undefined,
    q ? searchCondition(q) : undefined,
  );
}

export async function listItems(filters: ItemFilters) {
  const db = await getDb();
  const where = whereFor(filters);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select(publicColumns)
      .from(items)
      .where(where)
      .orderBy(desc(items.createdAt), desc(items.id))
      .limit(PAGE_SIZE)
      .offset((filters.page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(items).where(where),
  ]);
  return { items: rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export type PlaceCounts = Record<string, { lost: number; found: number }>;

export async function countsByPlace(): Promise<PlaceCounts> {
  const db = await getDb();
  const rows = await db
    .select({ place: items.place, type: items.type, total: count() })
    .from(items)
    .where(eq(items.status, "open"))
    .groupBy(items.place, items.type);
  const result: PlaceCounts = {};
  for (const row of rows) {
    result[row.place] ??= { lost: 0, found: 0 };
    result[row.place][row.type] = row.total;
  }
  return result;
}

export async function getTotals() {
  const db = await getDb();
  const [row] = await db
    .select({
      lost: sql<number>`count(*) filter (where ${items.status} = 'open' and ${items.type} = 'lost')::int`,
      found: sql<number>`count(*) filter (where ${items.status} = 'open' and ${items.type} = 'found')::int`,
      returned: sql<number>`count(*) filter (where ${items.status} = 'returned')::int`,
    })
    .from(items);
  return row;
}

export async function getItem(id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ item: items, owner: { id: users.id, name: users.name, phone: users.phone } })
    .from(items)
    .innerJoin(users, eq(users.id, items.userId))
    .where(eq(items.id, id.toLowerCase()));
  return row ?? null;
}

export async function findMatches(item: Item) {
  const db = await getDb();
  const opposite = item.type === "lost" ? "found" : "lost";
  const candidates = await db
    .select(publicColumns)
    .from(items)
    .where(
      and(
        eq(items.status, "open"),
        eq(items.type, opposite),
        ne(items.userId, item.userId),
        // A lost item can only match later finds; a found one, earlier losses.
        item.type === "lost"
          ? gte(items.occurredOn, addDays(item.occurredOn, -1))
          : gte(items.occurredOn, addDays(campusDate(), -120)),
      ),
    )
    .orderBy(desc(items.createdAt))
    .limit(400);
  return rankMatches(item, candidates);
}

/** For the item's owner: every claim, with a phone number only once they approved it. */
export async function getClaimsForOwner(itemId: string, ownerId: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: claims.id,
      message: claims.message,
      status: claims.status,
      createdAt: claims.createdAt,
      name: users.name,
      phone: users.phone,
    })
    .from(claims)
    .innerJoin(items, and(eq(items.id, claims.itemId), eq(items.userId, ownerId)))
    .innerJoin(users, eq(users.id, claims.userId))
    .where(eq(claims.itemId, itemId))
    .orderBy(claims.createdAt);
  return rows.map((row) => ({ ...row, phone: row.status === "approved" ? row.phone : null }));
}

export type OwnerClaim = Awaited<ReturnType<typeof getClaimsForOwner>>[number];

export async function getMyClaim(itemId: string, userId: string) {
  const db = await getDb();
  const [claim] = await db
    .select()
    .from(claims)
    .where(and(eq(claims.itemId, itemId), eq(claims.userId, userId)));
  return claim ?? null;
}

export async function getDashboard(userId: string) {
  const db = await getDb();
  const [reports, myClaims] = await Promise.all([
    db
      .select({
        ...publicColumns,
        waiting: sql<number>`count(${claims.id}) filter (where ${claims.status} = 'pending')::int`,
      })
      .from(items)
      .leftJoin(claims, eq(claims.itemId, items.id))
      .where(eq(items.userId, userId))
      .groupBy(items.id)
      .orderBy(desc(items.createdAt)),
    db
      .select({ ...publicColumns, claimStatus: claims.status })
      .from(claims)
      .innerJoin(items, eq(items.id, claims.itemId))
      .where(eq(claims.userId, userId))
      .orderBy(desc(claims.createdAt)),
  ]);
  return { reports, myClaims };
}

export async function countWaitingClaims(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ total: count() })
    .from(claims)
    .innerJoin(items, eq(items.id, claims.itemId))
    .where(and(eq(items.userId, userId), eq(items.status, "open"), eq(claims.status, "pending")));
  return row.total;
}

/** Slim rows for the map. Capped so a busy semester cannot balloon the page. */
export async function listOpenForMap() {
  const db = await getDb();
  return db
    .select({
      id: items.id,
      type: items.type,
      category: items.category,
      title: items.title,
      place: items.place,
      occurredOn: items.occurredOn,
    })
    .from(items)
    .where(eq(items.status, "open"))
    .orderBy(desc(items.createdAt))
    .limit(500);
}

export type MapReport = Awaited<ReturnType<typeof listOpenForMap>>[number];
