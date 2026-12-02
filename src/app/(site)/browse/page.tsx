import { X } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { FilterSelects } from "@/components/filter-selects";
import { ItemGrid } from "@/components/item-card";
import { button, Empty } from "@/components/ui";
import { CATEGORIES } from "@/data/categories";
import { PLACE_KINDS, placeName } from "@/data/places";
import { listItems, parseFilters, type ItemFilters } from "@/server/queries";

export const metadata: Metadata = {
  title: "Browse reports",
  description: "Search everything lost and found across OAU by hall, lecture theatre and category.",
};

const VIEWS = { all: "Everything", lost: "Lost", found: "Found", returned: "Returned" } as const;

function browseHref(filters: ItemFilters, change: Partial<ItemFilters>) {
  // Changing any filter goes back to page one unless the change is the page itself.
  const next = { ...filters, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.view !== "all") params.set("view", next.view);
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.place) params.set("place", next.place);
  if (next.kind) params.set("kind", next.kind);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/browse?${query}` : "/browse";
}

export default async function BrowsePage({ searchParams }: PageProps<"/browse">) {
  const filters = parseFilters(await searchParams);
  const { items, total, pages } = await listItems(filters);

  const active = [
    filters.q && { label: `“${filters.q}”`, clear: { q: undefined } },
    filters.category && {
      label: CATEGORIES[filters.category].label,
      clear: { category: undefined },
    },
    filters.kind && { label: PLACE_KINDS[filters.kind].label, clear: { kind: undefined } },
    filters.place && { label: placeName(filters.place), clear: { place: undefined } },
  ].filter((entry) => typeof entry === "object");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 md:pt-14">
      <h1 className="display text-4xl md:text-5xl">Browse the board</h1>

      <nav
        aria-label="Report type"
        className="-mx-4 mt-7 overflow-x-auto px-4 [scrollbar-width:none]"
      >
        <ul className="flex w-max gap-1 rounded-xl bg-adire-100 p-1">
          {Object.entries(VIEWS).map(([view, label]) => (
            <li key={view}>
              <Link
                href={browseHref(filters, { view: view as ItemFilters["view"] })}
                aria-current={filters.view === view ? "page" : undefined}
                scroll={false}
                className="block rounded-lg px-4 py-2.5 font-semibold text-muted hover:text-ink aria-[current=page]:bg-adire-700 aria-[current=page]:text-white"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Form
        // Remount when the URL changes so the uncontrolled fields always match it.
        key={browseHref(filters, {})}
        action="/browse"
        scroll={false}
        role="search"
        className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-[1.4fr_1fr_1fr_auto]"
      >
        {filters.view !== "all" ? <input type="hidden" name="view" value={filters.view} /> : null}
        {filters.kind ? <input type="hidden" name="kind" value={filters.kind} /> : null}
        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="q" className="sr-only">
            Search
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Item, place or code"
            className="field"
          />
        </div>
        <FilterSelects category={filters.category} place={filters.place} />
        <button className={button("primary", "col-span-2 lg:col-span-1")}>Search</button>
      </Form>

      <div className="mt-6 mb-5 flex min-h-10 flex-wrap items-center gap-2" aria-live="polite">
        <p className="mr-2 text-muted">
          {total} {total === 1 ? "report" : "reports"}
        </p>
        {active.map(({ label, clear }) => (
          <Link
            key={label}
            href={browseHref(filters, clear)}
            scroll={false}
            aria-label={`Remove filter ${label}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold hover:bg-adire-100"
          >
            {label} <X aria-hidden className="size-3.5" />
          </Link>
        ))}
      </div>

      {items.length ? (
        <ItemGrid items={items} />
      ) : (
        <Empty title="Nothing here yet">
          <p>
            Try fewer filters, or post a report. When someone reports the other half, it shows up on
            your item as a possible match.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/browse" className={button("quiet")}>
              Clear filters
            </Link>
            <Link href="/report" className={button("primary")}>
              Report an item
            </Link>
          </div>
        </Empty>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
          {filters.page > 1 ? (
            <Link
              href={browseHref(filters, { page: filters.page - 1 })}
              className={button("quiet")}
            >
              Newer
            </Link>
          ) : (
            <span />
          )}
          <p className="text-muted">
            Page {Math.min(filters.page, pages)} of {pages}
          </p>
          {filters.page < pages ? (
            <Link
              href={browseHref(filters, { page: filters.page + 1 })}
              className={button("quiet")}
            >
              Older
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
