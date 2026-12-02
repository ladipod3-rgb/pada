import type { Metadata } from "next";
import { getPlace } from "@/data/places";
import { listOpenForMap } from "@/server/queries";
import { MapExplorer } from "./map-explorer";

export const metadata: Metadata = {
  title: "Campus map",
  description: "Every open lost and found report at OAU, pinned to the building it belongs to.",
};

export default async function MapPage({ searchParams }: PageProps<"/map">) {
  const { place } = await searchParams;
  const initial = typeof place === "string" && getPlace(place) ? place : null;
  return (
    <>
      <h1 className="sr-only">Campus map</h1>
      <MapExplorer key={initial} reports={await listOpenForMap()} initialPlace={initial} />
    </>
  );
}
