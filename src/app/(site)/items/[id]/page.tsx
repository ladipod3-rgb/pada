import { CalendarDays, CircleCheck, MapPin, Printer, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CampusMap } from "@/components/campus-map";
import { ItemCard, ItemVisual } from "@/components/item-card";
import { button, Stamp, stampFor } from "@/components/ui";
import { CATEGORIES } from "@/data/categories";
import { getPlace, placeName } from "@/data/places";
import { formatDay, formatFullDay } from "@/lib/dates";
import { isOnMap, project } from "@/lib/geo";
import { site, siteUrl } from "@/lib/site";
import { findMatches, getClaimsForOwner, getItem, getMyClaim } from "@/server/queries";
import { getUser } from "@/server/session";
import { ClaimPanel } from "./claim-panel";
import { OwnerPanel } from "./owner-panel";
import { ShareButtons } from "./share-buttons";

const loadItem = cache(getItem);

export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const found = await loadItem((await params).id);
  if (!found) return { title: "Report not found" };
  const { item } = found;
  const verb = item.status === "returned" ? "Returned" : item.type === "lost" ? "Lost" : "Found";
  return {
    title: `${verb}: ${item.title}`,
    description: `${verb} at ${placeName(item.place)}, ${formatDay(item.occurredOn)}. ${item.description.slice(0, 120)}`,
  };
}

export default async function ItemPage({ params, searchParams }: PageProps<"/items/[id]">) {
  const [found, user, query] = await Promise.all([
    params.then(({ id }) => loadItem(id)),
    getUser(),
    searchParams,
  ]);
  if (!found) notFound();

  const { item, owner } = found;
  const isOwner = user?.id === owner.id;
  const open = item.status === "open";
  const [matches, claims, myClaim] = await Promise.all([
    open ? findMatches(item) : [],
    isOwner ? getClaimsForOwner(item.id, owner.id) : [],
    user && !isOwner ? getMyClaim(item.id, user.id) : null,
  ]);

  const place = getPlace(item.place);
  const pinned = place?.at && isOnMap(place.at) ? place.at : null;
  const approved = myClaim?.status === "approved";
  const ownerName = owner.name.split(" ")[0];
  const url = `${siteUrl()}/items/${item.id}`;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 md:pt-10">
      {query.posted && isOwner ? (
        <p
          role="status"
          className="mb-6 flex items-start gap-3 rounded-xl bg-returned px-5 py-4 text-white"
        >
          <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>
            <strong>Your report is live.</strong>{" "}
            {matches.length
              ? "There are already possible matches below."
              : "Share it in your class and hall groups while it is fresh."}
          </span>
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="tag-shape rounded-b-2xl bg-white p-3 [--cut:38px] sm:p-4 sm:[--cut:52px]">
            <div className="tag-shape tag-hole relative aspect-[4/3] overflow-hidden rounded-b-lg bg-adire-800 [--cut:30px] sm:[--cut:44px]">
              <ItemVisual item={item} sizes="(min-width: 1024px) 50vw, 100vw" priority />
            </div>
            <div className="flex items-center justify-between px-1 pt-4 pb-1">
              <Stamp kind={stampFor(item)} className="text-lg" />
              <span className="code text-xl text-adire-800 sm:text-2xl">{item.id}</span>
            </div>
          </div>
        </div>

        <div>
          <h1 className="display text-3xl break-words md:text-4xl">{item.title}</h1>
          <ul className="mt-5 space-y-2.5">
            <li className="flex gap-3">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-adire-600" />
              <span>
                <Link
                  href={`/places/${item.place}`}
                  className="font-bold underline decoration-adire-300 underline-offset-4 hover:decoration-adire-700"
                >
                  {placeName(item.place)}
                </Link>
                {item.placeDetail ? (
                  <span className="block text-muted">{item.placeDetail}</span>
                ) : null}
              </span>
            </li>
            <li className="flex gap-3">
              <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0 text-adire-600" />
              {formatFullDay(item.occurredOn)}
            </li>
            <li className="flex gap-3">
              <Tag aria-hidden className="mt-0.5 size-5 shrink-0 text-adire-600" />
              {CATEGORIES[item.category].label}
            </li>
          </ul>
          <p className="mt-6 text-lg leading-relaxed break-words whitespace-pre-line">
            {item.description}
          </p>
          <p className="mt-3 text-muted">Posted by {isOwner ? "you" : ownerName}</p>

          <div className="mt-8">
            {isOwner ? (
              <OwnerPanel
                item={{ id: item.id, type: item.type, status: item.status }}
                claims={claims}
              />
            ) : (
              <ClaimPanel
                item={{
                  id: item.id,
                  type: item.type,
                  status: item.status,
                  title: item.title,
                  question: item.question,
                }}
                ownerName={ownerName}
                signedIn={Boolean(user)}
                claimStatus={myClaim?.status ?? null}
                // Never serialised to the browser until the finder has said yes.
                contact={approved ? { phone: owner.phone, heldAt: item.heldAt } : null}
              />
            )}
          </div>

          {open ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <ShareButtons
                url={url}
                text={`${item.type === "lost" ? "Lost" : "Found"} at ${placeName(item.place)}: ${item.title}. See it on ${site.name}:`}
              />
              <Link href={`/items/${item.id}/poster`} className={button("quiet")}>
                <Printer aria-hidden className="size-4" /> Poster
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      {matches.length ? (
        <section className="pt-16">
          <h2 className="display text-2xl md:text-3xl">
            {item.type === "lost" ? "Could it be one of these?" : "Could it belong to one of them?"}
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Suggested from the kind of item, the words used, how close the places are and the dates.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {matches.map((match) => (
              <li key={match.item.id}>
                <ItemCard item={match.item} note={match.reasons.slice(1, 3).join(". ")} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {pinned ? (
        <section className="pt-16">
          <h2 className="display mb-5 text-2xl md:text-3xl">Where it was {item.type}</h2>
          <CampusMap
            counts={{ [item.place]: { lost: 0, found: 0, [item.type]: 1 } }}
            selected={item.place}
            center={project(pinned)}
            zoom={2.4}
            hrefFor="place"
            className="relative h-72 rounded-2xl md:h-96"
          />
        </section>
      ) : null}
    </div>
  );
}
