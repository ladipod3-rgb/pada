import type { Metadata } from "next";
import { getPlace } from "@/data/places";
import { addDays, campusDate } from "@/lib/dates";
import { requireUser } from "@/server/session";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "Report an item" };

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const query = await searchParams;
  const type = query.type === "lost" || query.type === "found" ? query.type : undefined;
  const place = typeof query.place === "string" && getPlace(query.place) ? query.place : undefined;

  const params = new URLSearchParams({ ...(type && { type }), ...(place && { place }) }).toString();
  await requireUser(params ? `/report?${params}` : "/report");

  const today = campusDate();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 md:pt-14">
      <h1 className="display text-4xl md:text-5xl">Report an item</h1>
      <ReportForm
        key={params}
        initialType={type}
        initialPlace={place}
        today={today}
        earliest={addDays(today, -365)}
      />
    </div>
  );
}
