"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PLACES, type Place } from "@/data/places";
import { isOnMap, MAP_SIZE, project } from "@/lib/geo";

type Counts = Record<string, { lost: number; found: number }>;
type Point = { x: number; y: number };
type View = { center: Point; zoom: number };

type Props = {
  counts: Counts;
  /** Where the map opens, in map units. Defaults to the middle of the academic area. */
  center?: Point;
  zoom?: number;
  /** Slug to highlight. The map glides there when it changes. */
  selected?: string | null;
  onSelect?: (slug: string) => void;
  /** Without onSelect, pins are links. A name, not a function, so server components can pass it. */
  hrefFor?: "browse" | "place";
  /** Show a dot and label for every known place, not only those with reports. */
  showPlaces?: boolean;
  /** Pan and zoom. Off for decorative maps so they never trap a scrolling thumb. */
  interactive?: boolean;
  className?: string;
};

const PINNED = PLACES.flatMap((place) =>
  place.at && isOnMap(place.at) ? [{ place, ...project(place.at) }] : [],
);
const DEFAULT_CENTER = { x: 640, y: 350 };
const MAX_ZOOM = 6;
const CLUSTER_PX = 34;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Cluster = { places: Place[]; x: number; y: number; lost: number; found: number };

/** Greedy merge of pins that would overlap at this scale. Fifty places, so O(n²) is fine. */
function cluster(counts: Counts, scale: number, selected?: string | null): Cluster[] {
  const clusters: Cluster[] = [];
  for (const { place, x, y } of PINNED) {
    const count = counts[place.slug];
    if (!count || count.lost + count.found === 0) continue;
    const near =
      place.slug === selected
        ? undefined
        : clusters.find(
            (other) =>
              other.places[0].slug !== selected &&
              Math.hypot(other.x - x, other.y - y) * scale < CLUSTER_PX,
          );
    if (near) {
      near.places.push(place);
      near.lost += count.lost;
      near.found += count.found;
    } else {
      clusters.push({ places: [place], x, y, ...count });
    }
  }
  return clusters;
}

function describe({ places, lost, found }: Cluster) {
  const where =
    places.length > 1 ? `${places[0].name} and ${places.length - 1} nearby` : places[0].name;
  const what = [lost && `${lost} lost`, found && `${found} found`].filter(Boolean).join(", ");
  return { where, what };
}

function pinColor({ lost, found }: Cluster) {
  if (lost && found) return "linear-gradient(90deg, var(--color-lost) 50%, var(--color-found) 50%)";
  return lost ? "var(--color-lost)" : "var(--color-found)";
}

export function CampusMap({
  counts,
  center = DEFAULT_CENTER,
  zoom = 1,
  selected,
  onSelect,
  hrefFor,
  showPlaces,
  interactive,
  className = "",
}: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [view, setView] = useState<View>({ center, zoom });
  const [gliding, setGliding] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Zoom 1 always covers the frame, so there is never an empty edge.
  const cover = size ? Math.max(size.width / MAP_SIZE.width, size.height / MAP_SIZE.height) : 1;
  const scale = cover * view.zoom;

  const settle = useCallback(
    (next: View): View => {
      if (!size) return next;
      const nextZoom = clamp(next.zoom, 1, MAX_ZOOM);
      const halfWidth = size.width / 2 / (cover * nextZoom);
      const halfHeight = size.height / 2 / (cover * nextZoom);
      return {
        zoom: nextZoom,
        center: {
          x: clamp(next.center.x, halfWidth, Math.max(halfWidth, MAP_SIZE.width - halfWidth)),
          y: clamp(next.center.y, halfHeight, Math.max(halfHeight, MAP_SIZE.height - halfHeight)),
        },
      };
    },
    [size, cover],
  );

  const shown = settle(view);
  const origin = size
    ? { x: size.width / 2 - shown.center.x * scale, y: size.height / 2 - shown.center.y * scale }
    : { x: 0, y: 0 };

  // Follow the selection during render rather than in an effect, to avoid a second paint.
  const [followed, setFollowed] = useState<string | null | undefined>(null);
  if (selected !== followed) {
    setFollowed(selected);
    const target = PINNED.find(({ place }) => place.slug === selected);
    if (target) {
      setGliding(true);
      setView({ center: { x: target.x, y: target.y }, zoom: Math.max(view.zoom, 2.4) });
    }
  }

  const zoomBy = (factor: number) => {
    setGliding(true);
    setView((current) => settle({ ...current, zoom: current.zoom * factor }));
  };

  /** Zoom while keeping the map point under (px, py) where it is. */
  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      if (!size) return;
      setGliding(false);
      setView((current) => {
        const from = settle(current);
        const nextZoom = clamp(from.zoom * factor, 1, MAX_ZOOM);
        const dx = px - size.width / 2;
        const dy = py - size.height / 2;
        const shift = 1 / (cover * from.zoom) - 1 / (cover * nextZoom);
        return settle({
          zoom: nextZoom,
          center: { x: from.center.x + dx * shift, y: from.center.y + dy * shift },
        });
      });
    },
    [size, cover, settle],
  );

  // React attaches wheel listeners as passive, which cannot preventDefault.
  useEffect(() => {
    const element = frame.current;
    if (!element || !interactive) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = element.getBoundingClientRect();
      zoomAt(Math.exp(-event.deltaY * 0.0016), event.clientX - box.left, event.clientY - box.top);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [interactive, zoomAt]);

  const pointers = useRef(new Map<number, Point>());

  const onPointerDown = (event: React.PointerEvent) => {
    if ((event.target as Element).closest("a, button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    setGliding(false);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, next);

    if (other) {
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      const box = event.currentTarget.getBoundingClientRect();
      if (before > 0) {
        zoomAt(after / before, (next.x + other.x) / 2 - box.left, (next.y + other.y) / 2 - box.top);
      }
      return;
    }
    setView((current) => {
      const from = settle(current);
      return settle({
        ...from,
        center: {
          x: from.center.x - (next.x - previous.x) / scale,
          y: from.center.y - (next.y - previous.y) / scale,
        },
      });
    });
  };

  const onPointerEnd = (event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
  };

  const clusters = useMemo(() => cluster(counts, scale, selected), [counts, scale, selected]);
  const labelled = showPlaces && scale > 1.5;
  const selectedPin = PINNED.find(({ place }) => place.slug === selected);
  const selectedHasReports = clusters.some((entry) =>
    entry.places.some((p) => p.slug === selected),
  );

  const position = (x: number, y: number) => ({
    left: `${(x / MAP_SIZE.width) * 100}%`,
    top: `${(y / MAP_SIZE.height) * 100}%`,
  });

  return (
    <div
      ref={frame}
      role="group"
      aria-label="Map of OAU campus"
      className={`on-dark overflow-hidden bg-adire-900 select-none ${interactive ? "cursor-grab touch-none active:cursor-grabbing" : ""} ${className || "relative"}`}
      {...(interactive && {
        onPointerDown,
        onPointerMove,
        onPointerUp: onPointerEnd,
        onPointerCancel: onPointerEnd,
      })}
    >
      {size ? (
        <div
          className="absolute"
          style={{
            width: MAP_SIZE.width * scale,
            height: MAP_SIZE.height * scale,
            left: origin.x,
            top: origin.y,
            transition: gliding
              ? "left .5s ease, top .5s ease, width .5s ease, height .5s ease"
              : undefined,
          }}
        >
          {/* A static SVG drawn at exact size, so there is nothing for next/image to optimise. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/campus-map.svg"
            alt=""
            draggable={false}
            className="absolute inset-0 size-full max-w-none"
          />

          {showPlaces
            ? PINNED.map(({ place, x, y }) => (
                <button
                  key={place.slug}
                  type="button"
                  onClick={() => onSelect?.(place.slug)}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 p-1.5"
                  style={position(x, y)}
                  aria-label={place.name}
                >
                  <span className="block size-2 rounded-full bg-white ring-2 ring-adire-900 transition-transform group-hover:scale-150" />
                  <span
                    className={`pointer-events-none absolute top-full left-1/2 -mt-0.5 -translate-x-1/2 rounded bg-adire-950/85 px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-white group-hover:z-10 group-hover:block group-focus-visible:block ${labelled ? "" : "hidden"}`}
                  >
                    {place.aka[0] && place.name.length > 18 ? place.aka[0] : place.name}
                  </span>
                </button>
              ))
            : null}

          {clusters.map((entry, index) => {
            const { where, what } = describe(entry);
            const slug = entry.places[0].slug;
            const active = entry.places.some((place) => place.slug === selected);
            const face = (
              <>
                <span
                  className={`code grid h-8 min-w-8 place-items-center rounded-full border-[2.5px] px-1 text-sm tracking-normal text-ink shadow-[0_3px_8px_rgb(11_16_54/.5)] transition-transform group-hover:scale-115 ${active ? "scale-125 border-ink ring-3 ring-white" : "border-white"}`}
                  style={{ background: pinColor(entry) }}
                >
                  {entry.lost + entry.found}
                </span>
                <span className="mx-auto -mt-px block h-2 w-0.5 bg-white" />
                <span className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 hidden -translate-x-1/2 rounded-lg bg-white px-3 py-2 text-left text-sm leading-tight whitespace-nowrap text-ink shadow-lg group-hover:block group-focus-visible:block">
                  <strong className="block">{where}</strong>
                  {what}
                </span>
              </>
            );
            const shared = {
              className:
                "group absolute -translate-x-1/2 -translate-y-full animate-pin hover:z-20 focus-visible:z-20",
              style: { ...position(entry.x, entry.y), animationDelay: `${index * 45}ms` },
              "aria-label": `${where}: ${what}`,
            };
            if (!onSelect && hrefFor) {
              return (
                <Link
                  key={slug}
                  href={hrefFor === "browse" ? `/browse?place=${slug}` : `/places/${slug}`}
                  {...shared}
                >
                  {face}
                </Link>
              );
            }
            return (
              <button
                key={slug}
                type="button"
                {...shared}
                onClick={() => {
                  if (entry.places.length > 1 && interactive && view.zoom < MAX_ZOOM) {
                    setGliding(true);
                    setView(settle({ center: entry, zoom: view.zoom * 2.2 }));
                  }
                  onSelect?.(slug);
                }}
              >
                {face}
              </button>
            );
          })}

          {selectedPin && !selectedHasReports ? (
            <span
              className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-white bg-adire-600 shadow-lg"
              style={position(selectedPin.x, selectedPin.y)}
            />
          ) : null}
        </div>
      ) : null}

      {interactive ? (
        <div className="absolute right-3 bottom-8 flex flex-col overflow-hidden rounded-lg bg-white text-ink shadow-lg">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => zoomBy(1.7)}
            className="grid size-11 place-items-center hover:bg-adire-100"
          >
            <Plus aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => zoomBy(1 / 1.7)}
            className="grid size-11 place-items-center border-t border-adire-100 hover:bg-adire-100"
          >
            <Minus aria-hidden className="size-5" />
          </button>
        </div>
      ) : null}
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
        className="absolute right-1.5 bottom-1 rounded bg-adire-950/70 px-1.5 py-0.5 text-[0.7rem] text-adire-200 hover:text-white"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
