import type { Metadata } from "next";
import Link from "next/link";
import { button, CategoryIcon, Empty, Stamp, stampFor } from "@/components/ui";
import { placeName } from "@/data/places";
import { formatDay } from "@/lib/dates";
import { getDashboard, type PublicItem } from "@/server/queries";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "My reports" };

const CLAIM_LABEL = {
  pending: "Waiting for a reply",
  approved: "Accepted. See their number",
  declined: "Not a match",
} as const;

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const { reports, myClaims } = await getDashboard(user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 md:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-4xl md:text-5xl">My reports</h1>
        <Link href="/report" className={button("primary")}>
          New report
        </Link>
      </div>

      <section className="mt-8">
        {reports.length ? (
          <ul className="space-y-3">
            {reports.map((item) => (
              <Row
                key={item.id}
                item={item}
                note={
                  item.status === "open" && item.waiting
                    ? `${item.waiting} ${item.waiting === 1 ? "reply" : "replies"} to check`
                    : undefined
                }
                highlight={item.status === "open" && item.waiting > 0}
              />
            ))}
          </ul>
        ) : (
          <Empty title="No reports yet">
            <p>When you report something, replies and possible matches will show up here.</p>
          </Empty>
        )}
      </section>

      <section className="mt-14">
        <h2 className="display text-2xl md:text-3xl">Items I replied to</h2>
        {myClaims.length ? (
          <ul className="mt-5 space-y-3">
            {myClaims.map((item) => (
              <Row
                key={item.id}
                item={item}
                note={CLAIM_LABEL[item.claimStatus]}
                highlight={item.claimStatus === "approved" && item.status === "open"}
              />
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-muted">
            Nothing yet. If you spot something that is yours,{" "}
            <Link
              href="/browse?view=found"
              className="font-semibold text-adire-700 underline underline-offset-4"
            >
              browse found items
            </Link>{" "}
            and answer the finder&rsquo;s question.
          </p>
        )}
      </section>
      <p className="mt-14 text-sm text-muted">Logged in as {user.email}</p>
    </div>
  );
}

function Row({ item, note, highlight }: { item: PublicItem; note?: string; highlight?: boolean }) {
  return (
    <li>
      <Link
        href={`/items/${item.id}`}
        className={`flex items-center gap-4 rounded-xl bg-white p-4 hover:ring-2 hover:ring-adire-300 ${highlight ? "ring-2 ring-found" : ""}`}
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-adire-700 text-white">
          <CategoryIcon category={item.category} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-bold">{item.title}</span>
          <span className="block truncate text-muted">
            {placeName(item.place)}, {formatDay(item.occurredOn)}
          </span>
          {note ? (
            <span className={`mt-0.5 block font-semibold ${highlight ? "text-ink" : "text-muted"}`}>
              {note}
            </span>
          ) : null}
        </span>
        <Stamp kind={stampFor(item)} />
      </Link>
    </li>
  );
}
