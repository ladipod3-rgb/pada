"use client";

import { useState, useTransition } from "react";
import { button } from "@/components/ui";
import { decideClaim, deleteItem, markReturned } from "@/server/actions/items";
import type { OwnerClaim } from "@/server/queries";
import { ContactButtons } from "./claim-panel";

type Props = {
  item: { id: string; type: "lost" | "found"; status: "open" | "returned" };
  claims: OwnerClaim[];
};

export function OwnerPanel({ item, claims }: Props) {
  const [pending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const open = item.status === "open";
  const approved = claims.find((claim) => claim.status === "approved");
  const waiting = claims.filter((claim) => claim.status === "pending");
  const declined = claims.filter((claim) => claim.status === "declined").length;

  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6" aria-busy={pending}>
      <h2 className="display text-2xl">
        {open
          ? approved
            ? "Arrange the handover"
            : waiting.length
              ? `${waiting.length} ${waiting.length === 1 ? "person has" : "people have"} replied`
              : "No replies yet"
          : "Back where it belongs"}
      </h2>

      {!open ? <p className="mt-2 text-muted">You marked this as returned. Well done.</p> : null}
      {open && !approved && !waiting.length ? (
        <p className="mt-2 text-muted">
          Replies land here and under My reports. Sharing the link or putting up a poster helps
          most.
        </p>
      ) : null}

      {open && approved ? (
        <div className="mt-4 rounded-xl bg-mist p-4">
          <p className="font-bold">{approved.name}</p>
          <p className="mt-1 break-words">{approved.message}</p>
          {approved.phone ? (
            <ContactButtons
              phone={approved.phone}
              text={`Hi ${approved.name}, about ${item.id.toUpperCase()} on Padà. When can we meet?`}
            />
          ) : null}
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => decideClaim(approved.id, "declined"))}
            className="mt-3 py-2 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
          >
            It did not work out, reopen this
          </button>
        </div>
      ) : null}

      {open && waiting.length ? (
        <ul className="mt-4 space-y-3">
          {waiting.map((claim) => (
            <li key={claim.id} className="rounded-xl bg-mist p-4">
              <p className="font-bold">{claim.name}</p>
              <p className="mt-1 break-words">{claim.message}</p>
              {approved ? null : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => startTransition(() => decideClaim(claim.id, "approved"))}
                    className={button("primary")}
                  >
                    {item.type === "found" ? "That is the owner" : "That is mine"}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => startTransition(() => decideClaim(claim.id, "declined"))}
                    className={button("quiet")}
                  >
                    Not a match
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {open && !approved && waiting.length ? (
        <p className="mt-3 text-sm text-muted">
          Accepting someone shows you each other&rsquo;s phone numbers
          {item.type === "found" ? ", and tells them where the item is" : ""}.
        </p>
      ) : null}
      {declined ? (
        <p className="mt-3 text-sm text-muted">
          {declined} {declined === 1 ? "reply" : "replies"} declined.
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3 border-t border-adire-100 pt-5">
        {open ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => markReturned(item.id))}
            className={button(approved ? "found" : "quiet")}
          >
            Mark as returned
          </button>
        ) : null}
        {confirmingDelete ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => startTransition(() => deleteItem(item.id))}
              className={button("danger")}
            >
              Yes, delete it for good
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className={button("quiet")}
            >
              Keep it
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className={button("danger")}
          >
            Delete report
          </button>
        )}
      </div>
    </section>
  );
}
