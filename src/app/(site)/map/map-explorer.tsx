"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CampusMap } from "@/components/campus-map";
import { PlaceOptions } from "@/components/place-options";
import { button, CategoryIcon, Stamp } from "@/components/ui";
import { getPlace, placeName } from "@/data/places";
import { formatDay } from "@/lib/dates";
import type { MapReport } from "@/server/queries";

const TYPES = { all: "All", lost: "Lost", found: "Found" } as const;

export function MapExplorer({
  reports,
  initialPlace,
}: {
  reports: MapReport[];
  initialPlace: string | null;
}) {
  const [type, setType] = useState<keyof typeof TYPES>("all");
  const [selected, setSelected] = useState(initialPlace);

  const visible = useMemo(
    () => reports.filter((report) => type === "all" || report.type === type),
    [reports, type],
  );
  const counts = useMemo(() => {
    const result: Record<string, { lost: number; found: number }> = {};
    for (const report of visible) {
      result[report.place] ??= { lost: 0, found: 0 };
      result[report.place][report.type] += 1;
    }
    return result;
  }, [visible]);

  const place = selected ? getPlace(selected) : undefined;
  const listed = place ? visible.filter((report) => report.place === place.slug) : visible;

  return (
    <div className="-mb-20 flex flex-col md:h-[calc(100dvh-var(--chrome))] md:min-h-[34rem] md:flex-row-reverse">
      <CampusMap
        counts={counts}
        selected={selected}
        onSelect={setSelected}
        showPlaces
        interactive
        className="relative h-[52dvh] min-h-72 md:h-auto md:flex-1"
      />

      <section aria-label="Reports" className="flex flex-col bg-white md:w-[23rem] lg:w-[26rem]">
        <div className="border-b border-adire-100 p-4">
          <label htmlFor="map-place" className="sr-only">
            Jump to a place
          </label>
          <select
            id="map-place"
            className="field"
            value={selected ?? ""}
            onChange={(event) => setSelected(event.target.value || null)}
          >
            <option value="">Whole campus</option>
            <PlaceOptions />
          </select>
          <div
            role="group"
            aria-label="Report type"
            className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-adire-100 p-1"
          >
            {Object.entries(TYPES).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={type === key}
                onClick={() => setType(key as keyof typeof TYPES)}
                className="min-h-10 rounded-md font-semibold text-muted hover:text-ink aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {place ? (
          <div className="border-b border-adire-100 p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="display text-xl">{place.name}</h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Show the whole campus"
                className="-mt-2 -mr-2 grid size-10 shrink-0 place-items-center rounded-md text-muted hover:text-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <p className="mt-1 text-muted">{place.about}</p>
            {place.at ? null : (
              <p className="mt-2 text-sm text-muted">We have not pinned this one to the map.</p>
            )}
            <Link
              href={`/places/${place.slug}`}
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-adire-700 hover:underline"
            >
              More about this place <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        ) : null}

        <div className="flex-1 md:overflow-y-auto" aria-live="polite">
          {listed.length ? (
            <ul className="divide-y divide-adire-100">
              {listed.map((report) => (
                <li key={report.id}>
                  <Link
                    href={`/items/${report.id}`}
                    className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-mist focus-visible:-outline-offset-3"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-adire-700 text-white">
                      <CategoryIcon category={report.category} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{report.title}</span>
                      <span className="block truncate text-sm text-muted">
                        {place ? formatDay(report.occurredOn) : placeName(report.place)}
                      </span>
                    </span>
                    <Stamp kind={report.type} className="text-xs" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-6 text-center">
              <p className="font-bold">Nothing open here right now</p>
              <p className="mt-1 text-muted">Lost or found something at this spot?</p>
              <Link
                href={selected ? `/report?place=${selected}` : "/report"}
                className={button("primary", "mt-4")}
              >
                Report it
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
