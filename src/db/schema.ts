import { sql } from "drizzle-orm";
import {
  customType,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { CATEGORY_KEYS } from "../data/categories";

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
});
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const itemType = pgEnum("item_type", ["lost", "found"]);
export const itemStatus = pgEnum("item_status", ["open", "returned"]);
export const claimStatus = pgEnum("claim_status", ["pending", "approved", "declined"]);
export const category = pgEnum("category", CATEGORY_KEYS);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the cookie token, so a leaked table cannot be replayed as logins. */
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  bytes: bytea("bytes").notNull(),
  createdAt: createdAt(),
});

export const items = pgTable(
  "items",
  {
    /** Short human code, e.g. pd-7k2qx. Doubles as the URL and what goes on a poster. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: itemType("type").notNull(),
    status: itemStatus("status").notNull().default("open"),
    category: category("category").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    place: text("place").notNull(),
    placeDetail: text("place_detail"),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    heldAt: text("held_at"),
    question: text("question"),
    imageId: uuid("image_id").references(() => images.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
  },
  (t) => [
    index("items_feed_idx").on(t.status, t.createdAt),
    index("items_place_idx").on(t.place),
    index("items_user_idx").on(t.userId),
  ],
);

export const claims = pgTable(
  "claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    status: claimStatus("status").notNull().default("pending"),
    createdAt: createdAt(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("claims_one_per_user").on(t.itemId, t.userId),
    // The database, not the UI, guarantees an item is handed to one person only.
    uniqueIndex("claims_one_approved")
      .on(t.itemId)
      .where(sql`${t.status} = 'approved'`),
    index("claims_user_idx").on(t.userId),
  ],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export type User = typeof users.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Claim = typeof claims.$inferSelect;
