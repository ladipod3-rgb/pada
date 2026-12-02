import { Footprints, MessageCircleQuestion } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CampusMap } from "@/components/campus-map";
import { ItemGrid } from "@/components/item-card";
import { button, Empty } from "@/components/ui";
import { getPlace, nearbyPlaces, PLACE_KINDS } from "@/data/places";
import { isOnMap, project, walkingMinutes } from "@/lib/geo";
import { countsByPlace, listItems } from "@/server/queries";

export async function generateMetadata({ params }: PageProps<"/places/[slug]">): Promise<Metadata> {
  const place = getPlace((await params).slug);
  if (!place) return {};
  return {
    title: `Lost and found at ${place.name}`,
    description: `Open lost and found reports at ${place.name}, OAU. ${place.about}`,
  };
}

export default async function PlacePage({ params }: PageProps<"/places/[slug]">) {
  const place = getPlace((await params).slug);
  if (!place) notFound();

  const [counts, { items, total }] = await Promise.all([
    countsByPlace(),
    listItems({ view: "all", place: place.slug, page: 1 }),
  ]);
  const kind = PLACE_KINDS[place.kind];
  const nearby = nearbyPlaces(place);
  const pinned = place.at && isOnMap(place.at) ? place.at : null;

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-adire-900 text-white">
        {pinned ? (
          <CampusMap
            counts={counts}
            selected={place.slug}
            center={project(pinned)}
            zoom={2.6}
            hrefFor="place"
            className="relative h-64 md:absolute md:inset-y-0 md:right-0 md:left-1/2 md:h-auto md:[mask-image:linear-gradient(90deg,transparent,#000_20%)]"
          />
        ) : null}
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 md:pointer-events-none md:flex md:min-h-[26rem] md:items-center md:py-16">
          <div className="max-w-xl md:pointer-events-auto md:max-w-[46%]">
            <Link
              href={`/places#${place.kind}`}
              className="text-adire-200 hover:text-white hover:underline"
            >
              {kind.label}
            </Link>
            <h1 className="display mt-2 text-4xl break-words lg:text-5xl">{place.name}</h1>
            <p className="mt-4 text-lg text-adire-200">{place.about}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/report?type=lost&place=${place.slug}`} className={button("lost")}>
                I lost something here
              </Link>
              <Link href={`/report?type=found&place=${place.slug}`} className={button("found")}>
                I found something here
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-12 sm:px-6 lg:grid-cols-[1fr_20rem]">
        <section>
          <h2 className="display mb-6 text-2xl md:text-3xl">
            {total ? `${total} open ${total === 1 ? "report" : "reports"}` : "Open reports"}
          </h2>
          {items.length ? (
            <ItemGrid items={items} compact />
          ) : (
            <Empty title="All clear">
              <p>Nothing is missing or waiting here at the moment.</p>
            </Empty>
          )}
          {total > items.length ? (
            <Link href={`/browse?place=${place.slug}`} className={button("quiet", "mt-8")}>
              See all {total}
            </Link>
          ) : null}
        </section>

        <aside className="space-y-9">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <MessageCircleQuestion aria-hidden className="size-5 text-adire-600" /> Who to ask
            </h2>
            <p className="mt-2 text-muted">{kind.advice}</p>
          </div>
          {nearby.length ? (
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Footprints aria-hidden className="size-5 text-adire-600" /> Close by
              </h2>
              <ul className="mt-2">
                {nearby.map(({ place: other, metres }) => (
                  <li key={other.slug} className="border-b border-adire-200">
                    <Link
                      href={`/places/${other.slug}`}
                      className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-adire-600"
                    >
                      <span className="font-semibold">{other.name}</span>
                      <span className="shrink-0 text-sm text-muted">
                        {walkingMinutes(metres)} min walk
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {place.aka.length ? (
            <p className="text-muted">
              Also searchable as {new Intl.ListFormat("en-GB").format(place.aka)}.
            </p>
          ) : null}
        </aside>
      </div>
    </>
  );
}
