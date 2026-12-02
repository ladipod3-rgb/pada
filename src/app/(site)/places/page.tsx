import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Adire } from "@/components/adire";
import type { Category } from "@/data/categories";
import { PLACE_KINDS, PLACES, type PlaceKind } from "@/data/places";
import { countsByPlace } from "@/server/queries";

export const metadata: Metadata = {
  title: "Halls, lecture theatres and faculties",
  description:
    "Every hall of residence, lecture theatre and faculty at OAU, with open lost and found reports for each.",
};

const KIND_CLOTH: Record<PlaceKind, Category> = {
  hall: "keys",
  lecture: "books",
  faculty: "phone",
  hub: "accessory",
};

export default async function PlacesPage() {
  const counts = await countsByPlace();
  const kinds = Object.entries(PLACE_KINDS) as [PlaceKind, (typeof PLACE_KINDS)[PlaceKind]][];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 md:pt-14">
      <h1 className="display max-w-3xl text-4xl md:text-5xl">
        Where were you when you last had it?
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Pick the place. You will see what has been reported there, who to ask, and what is close by.
      </p>

      {kinds.map(([kind, { label, advice }]) => (
        <section key={kind} id={kind} className="pt-14">
          <div className="grid overflow-hidden rounded-t-2xl bg-adire-800 text-white sm:grid-cols-[1fr_38%]">
            <div className="p-5 md:p-7">
              <h2 className="display text-2xl md:text-3xl">{label}</h2>
              <p className="mt-2 max-w-xl text-adire-200">{advice}</p>
            </div>
            <div className="relative hidden sm:block">
              <Adire
                seed={`kind-${kind}`}
                category={KIND_CLOTH[kind]}
                cell={64}
                className="absolute inset-0"
              />
            </div>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-b-2xl bg-adire-100 sm:grid-cols-2 lg:grid-cols-3">
            {PLACES.filter((place) => place.kind === kind).map((place) => {
              const { lost = 0, found = 0 } = counts[place.slug] ?? {};
              return (
                <li key={place.slug} className="bg-white last:grow">
                  <Link
                    href={`/places/${place.slug}`}
                    className="group flex h-full flex-col p-5 hover:bg-mist focus-visible:-outline-offset-3"
                  >
                    <h3 className="flex items-start justify-between gap-3 text-lg leading-snug font-bold">
                      {place.name}
                      <ArrowRight
                        aria-hidden
                        className="mt-1 size-4 shrink-0 text-adire-300 transition-transform group-hover:translate-x-1 group-hover:text-adire-700"
                      />
                    </h3>
                    <p className="mt-1 mb-4 text-[0.95rem] text-muted">{place.about}</p>
                    <p className="mt-auto flex gap-2 text-sm font-semibold">
                      {lost ? (
                        <span className="rounded bg-lost px-2 py-0.5">{lost} lost</span>
                      ) : null}
                      {found ? (
                        <span className="rounded bg-found px-2 py-0.5">{found} found</span>
                      ) : null}
                      {!lost && !found ? (
                        <span className="font-normal text-muted">No open reports</span>
                      ) : null}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
