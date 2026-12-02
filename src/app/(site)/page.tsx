import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { Adire } from "@/components/adire";
import { CampusMap } from "@/components/campus-map";
import { HeroMap } from "@/components/hero-map";
import { ItemGrid } from "@/components/item-card";
import { button, CategoryIcon, Empty } from "@/components/ui";
import { CATEGORIES, CATEGORY_KEYS } from "@/data/categories";
import { PLACES, type PlaceKind } from "@/data/places";
import { countsByPlace, getTotals, listItems, type PlaceCounts } from "@/server/queries";

export default async function HomePage() {
  const [counts, totals, latest] = await Promise.all([
    countsByPlace(),
    getTotals(),
    listItems({ view: "all", page: 1 }),
  ]);

  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-adire-900 text-white">
        <HeroMap counts={counts} />
        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 md:min-h-[38rem] md:pt-20 md:pb-20 lg:min-h-[42rem] lg:pt-24">
          <div className="relative max-w-xl md:max-w-[26rem] lg:max-w-xl">
            <h1 className="display text-[2.6rem] sm:text-6xl md:text-5xl lg:text-[4.25rem]">
              Lost it in Ife? Someone has seen it.
            </h1>
            <p className="mt-5 max-w-md text-lg text-adire-200">
              Every pin is something waiting to go home, from Angola Hall to the PG lecture theatre.
            </p>
            <form
              action="/browse"
              role="search"
              className="mt-7 flex max-w-md rounded-lg bg-white p-1.5"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search lost and found items
              </label>
              <input
                id="hero-search"
                name="q"
                type="search"
                placeholder="Calculator, ID card, Moremi…"
                className="min-w-0 flex-1 rounded-md bg-transparent px-3 text-base text-ink placeholder:text-[#747ca6]"
              />
              <button className={button("primary", "px-4")} aria-label="Search">
                <Search aria-hidden className="size-5" />
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/report?type=lost" className={button("lost")}>
                I lost something
              </Link>
              <Link href="/report?type=found" className={button("found")}>
                I found something
              </Link>
            </div>
          </div>
        </div>
        <div className="relative mt-8 h-80 md:hidden">
          <CampusMap
            counts={counts}
            hrefFor="browse"
            zoom={1.25}
            className="absolute inset-0 [mask-image:linear-gradient(transparent,#000_18%)]"
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 className="display text-3xl md:text-4xl">Fresh on the board</h2>
          <p className="text-muted">
            {totals.lost} lost, {totals.found} found
            {totals.returned ? `, ${totals.returned} already back home` : ""}
          </p>
        </div>
        {latest.items.length ? (
          <>
            <ItemGrid items={latest.items.slice(0, 8)} />
            <Link href="/browse" className={button("quiet", "mt-8")}>
              See all reports <ArrowRight aria-hidden className="size-4" />
            </Link>
          </>
        ) : (
          <Empty title="Nothing on the board yet">
            <p>Be the first. Report what you lost or what you picked up.</p>
          </Empty>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 md:pt-28">
        <h2 className="display text-3xl md:text-4xl">What are you looking for?</h2>
        {/* Ten swatches laid edge to edge, so the section reads as one length of cloth. */}
        <ul className="mt-7 grid grid-cols-2 overflow-hidden rounded-2xl sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORY_KEYS.map((key) => (
            <li key={key} className="last:max-lg:sm:col-span-3">
              <Link
                href={`/browse?category=${key}`}
                className="group on-dark relative flex h-36 items-end overflow-hidden p-3 md:h-44 focus-visible:-outline-offset-4"
              >
                <Adire
                  seed={`cloth-${key}`}
                  category={key}
                  cell={72}
                  className="absolute inset-0 transition-transform duration-500 group-hover:scale-110"
                />
                <span className="relative flex items-center gap-2 rounded-md bg-white px-3 py-2 text-[0.95rem] leading-tight font-bold text-ink transition-colors group-hover:bg-found">
                  <CategoryIcon category={key} className="size-4.5 shrink-0" />
                  {CATEGORIES[key].label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 pt-20 sm:px-6 md:grid-cols-[1fr_1.3fr] md:pt-28">
        <div>
          <h2 className="display text-3xl md:text-4xl">Nobody gets your number until you say so</h2>
          <p className="mt-4 max-w-md text-lg text-muted">
            Posting &ldquo;I found an iPhone, call me&rdquo; in a class group invites every thief on
            campus. Here the owner has to prove it first.
          </p>
        </div>
        <ol className="relative space-y-8 border-l-2 border-dashed border-adire-300 pl-8">
          {[
            [
              "The finder sets a question",
              "Something only the owner knows, like what is written on the back of the calculator.",
            ],
            [
              "The owner answers it",
              "Answers go to the finder privately. Wrong answers can be declined without a word.",
            ],
            [
              "You both get contacts and meet",
              "Choose somewhere busy in daylight, like the Library entrance or a porters' lodge.",
            ],
          ].map(([title, text], index) => (
            <li key={title} className="relative">
              <span className="code absolute top-0 -left-[3.1rem] grid size-9 place-items-center rounded-full bg-adire-700 text-white">
                {index + 1}
              </span>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-1 max-w-lg text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 md:pt-28">
        <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
          <PlaceColumn title="Check your hall" kind="hall" counts={counts} />
          <PlaceColumn title="Check the last theatre you sat in" kind="lecture" counts={counts} />
        </div>
      </section>
    </>
  );
}

function PlaceColumn({
  title,
  kind,
  counts,
}: {
  title: string;
  kind: PlaceKind;
  counts: PlaceCounts;
}) {
  const total = (slug: string) => (counts[slug]?.lost ?? 0) + (counts[slug]?.found ?? 0);
  const places = PLACES.filter((place) => place.kind === kind)
    .toSorted((a, b) => total(b.slug) - total(a.slug))
    .slice(0, 9);

  return (
    <div>
      <h2 className="display text-2xl md:text-3xl">{title}</h2>
      <ul className="mt-4">
        {places.map((place) => (
          <li key={place.slug} className="border-b border-adire-200">
            <Link
              href={`/places/${place.slug}`}
              className="group flex min-h-12 items-center justify-between gap-4 py-2.5 hover:text-adire-600"
            >
              <span className="font-semibold">{place.name}</span>
              <span className="shrink-0 text-sm text-muted">
                {total(place.slug) ? `${total(place.slug)} open` : "All clear"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={`/places#${kind}`}
        className="mt-4 inline-flex items-center gap-1.5 py-2 font-semibold text-adire-700 hover:underline"
      >
        See every place <ArrowRight aria-hidden className="size-4" />
      </Link>
    </div>
  );
}
