import { MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/data/categories";
import { placeName } from "@/data/places";
import { formatDay } from "@/lib/dates";
import type { PublicItem } from "@/server/queries";
import { Adire } from "./adire";
import { CategoryIcon, Stamp, stampFor } from "./ui";

/** The photo if there is one, otherwise the item's own adire cloth. */
export function ItemVisual({
  item,
  sizes,
  priority,
}: {
  item: Pick<PublicItem, "id" | "category" | "imageId" | "title">;
  sizes: string;
  priority?: boolean;
}) {
  if (item.imageId) {
    return (
      <Image
        src={`/api/images/${item.imageId}`}
        alt={`Photo of ${item.title}`}
        fill
        // Already resized before upload; skipping the optimiser keeps the Vercel bill at zero.
        unoptimized
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
    );
  }
  return (
    <>
      <Adire seed={item.id} category={item.category} className="absolute inset-0" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-13 place-items-center sm:size-[4.5rem] rounded-full bg-white text-adire-800">
          <CategoryIcon category={item.category} className="size-6 sm:size-8" />
        </span>
      </span>
    </>
  );
}

export function ItemCard({ item, note }: { item: PublicItem; note?: string }) {
  const kind = stampFor(item);
  return (
    <Link
      href={`/items/${item.id}`}
      className="tag-swing block h-full rounded-b-xl focus-visible:outline-offset-4"
      style={{ "--swing": item.id.charCodeAt(4) % 2 ? "1.6deg" : "-1.6deg" } as React.CSSProperties}
    >
      <article className="tag-shape flex h-full flex-col rounded-b-xl bg-white">
        <div className="tag-hole relative aspect-[4/3] overflow-hidden bg-adire-800">
          <ItemVisual item={item} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" />
          <Stamp kind={kind} className="absolute bottom-2.5 left-2.5" />
        </div>
        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <h3 className="line-clamp-2 text-[1.05rem] leading-snug font-bold">{item.title}</h3>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
            <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="line-clamp-2">{placeName(item.place)}</span>
          </p>
          {note ? <p className="mt-2 text-sm font-semibold text-adire-700">{note}</p> : null}
          <div className="mt-auto pt-3">
            <div className="perforated" />
            <p className="mt-2 flex items-baseline justify-between gap-2 text-xs text-muted">
              <span>{formatDay(item.occurredOn)}</span>
              <span className="code text-[0.8rem]" title={CATEGORIES[item.category].label}>
                {item.id}
              </span>
            </p>
          </div>
        </div>
      </article>
    </Link>
  );
}

export function ItemGrid({ items, compact }: { items: PublicItem[]; compact?: boolean }) {
  return (
    <ul
      className={`grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 ${compact ? "" : "lg:grid-cols-4"}`}
    >
      {items.map((item) => (
        <li key={item.id}>
          <ItemCard item={item} />
        </li>
      ))}
    </ul>
  );
}
