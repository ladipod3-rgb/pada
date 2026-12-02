import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { images } from "@/db/schema";

export async function GET(_: Request, { params }: RouteContext<"/api/images/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response("Not found", { status: 404 });

  const db = await getDb();
  const [image] = await db
    .select({ bytes: images.bytes })
    .from(images)
    .where(eq(images.id, id.data));
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      // Short at the edge, so a deleted photo is gone within the hour and not cached for good.
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
