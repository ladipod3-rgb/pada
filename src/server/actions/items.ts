"use server";

import { randomInt } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { claims, images, items } from "@/db/schema";
import { isJpeg, MAX_PHOTO_BYTES } from "@/lib/photo";
import { site } from "@/lib/site";
import { claimSchema, fieldErrors, itemSchema, type FieldErrors } from "@/lib/validation";
import { allow } from "../rate-limit";
import { getUser, requireUser } from "../session";

export type FormState = { errors?: FieldErrors };

const SIGNED_OUT: FormState = {
  errors: { form: "You have been logged out. Log in again in another tab, then retry." },
};

// No 0/O, 1/I/L or U: codes get read off posters and over the phone.
const ALPHABET = "23456789abcdefghjkmnpqrstvwxyz";
const newCode = () =>
  `${site.codePrefix}-${Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export async function createItem(form: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return SIGNED_OUT;

  const raw = Object.fromEntries([...form].filter(([, value]) => typeof value === "string"));
  const parsed = itemSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const photo = form.get("photo");
  let bytes: Uint8Array | null = null;
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_PHOTO_BYTES) return { errors: { photo: "That photo is too large" } };
    bytes = new Uint8Array(await photo.arrayBuffer());
    // Trust the bytes, not the MIME type the browser claims.
    if (!isJpeg(bytes)) return { errors: { photo: "That file is not a photo we can read" } };
  }

  if (!(await allow(`report:${user.id}`, 10, 60))) {
    return { errors: { form: "That is a lot of reports in one hour. Try again later." } };
  }

  const db = await getDb();
  const id = await db.transaction(async (tx) => {
    const [image] = bytes
      ? await tx.insert(images).values({ bytes }).returning({ id: images.id })
      : [];
    for (let attempt = 0; attempt < 5; attempt++) {
      const [created] = await tx
        .insert(items)
        .values({ ...parsed.data, id: newCode(), userId: user.id, imageId: image?.id })
        .onConflictDoNothing({ target: items.id })
        .returning({ id: items.id });
      if (created) return created.id;
    }
    throw new Error("Could not allocate an item code");
  });

  redirect(`/items/${id}?posted=1`);
}

export async function createClaim(
  itemId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser(`/items/${itemId}`);
  const parsed = claimSchema.safeParse({ message: String(form.get("message") ?? "") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (!(await allow(`claim:${user.id}`, 10, 60))) {
    return { errors: { form: "That is a lot of messages in one hour. Try again later." } };
  }

  const db = await getDb();
  const [item] = await db
    .select({ userId: items.userId, status: items.status })
    .from(items)
    .where(eq(items.id, itemId));
  if (!item || item.status !== "open") {
    return { errors: { form: "This report has been closed." } };
  }
  if (item.userId === user.id) return { errors: { form: "This is your own report." } };

  await db
    .insert(claims)
    .values({ itemId, userId: user.id, message: parsed.data.message })
    .onConflictDoNothing();
  refresh();
  return {};
}

/** Approving reveals phone numbers both ways, so every condition is re-checked here. */
export async function decideClaim(claimId: string, decision: "approved" | "declined") {
  const user = await requireUser("/dashboard");
  const db = await getDb();

  await db.transaction(async (tx) => {
    const [claim] = await tx
      .select({ itemId: claims.itemId })
      .from(claims)
      .innerJoin(items, eq(items.id, claims.itemId))
      .where(and(eq(claims.id, claimId), eq(items.userId, user.id), eq(items.status, "open")))
      .for("update", { of: items });
    if (!claim) return;

    if (decision === "approved") {
      const [taken] = await tx
        .select({ id: claims.id })
        .from(claims)
        .where(and(eq(claims.itemId, claim.itemId), eq(claims.status, "approved")));
      if (taken) return;
    }
    await tx
      .update(claims)
      .set({ status: decision, decidedAt: new Date() })
      .where(
        and(
          eq(claims.id, claimId),
          // An approval can be withdrawn if the handover falls through.
          inArray(claims.status, decision === "approved" ? ["pending"] : ["pending", "approved"]),
        ),
      );
  });
  refresh();
}

export async function markReturned(itemId: string) {
  const user = await requireUser(`/items/${itemId}`);
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [item] = await tx
      .update(items)
      .set({ status: "returned", returnedAt: new Date() })
      .where(and(eq(items.id, itemId), eq(items.userId, user.id), eq(items.status, "open")))
      .returning({ id: items.id });
    if (!item) return;
    await tx
      .update(claims)
      .set({ status: "declined", decidedAt: new Date() })
      .where(and(eq(claims.itemId, itemId), eq(claims.status, "pending")));
  });
  refresh();
}

export async function deleteItem(itemId: string) {
  const user = await requireUser(`/items/${itemId}`);
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [item] = await tx
      .delete(items)
      .where(and(eq(items.id, itemId), eq(items.userId, user.id)))
      .returning({ imageId: items.imageId });
    if (item?.imageId) await tx.delete(images).where(eq(images.id, item.imageId));
  });
  redirect("/dashboard");
}
