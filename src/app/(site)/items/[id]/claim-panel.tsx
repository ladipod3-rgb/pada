"use client";

import { Clock, Lock, Phone } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { FormError, TextArea } from "@/components/form";
import { button } from "@/components/ui";
import { displayPhone, whatsappLink } from "@/lib/phone";
import { createClaim } from "@/server/actions/items";

type Props = {
  item: {
    id: string;
    type: "lost" | "found";
    status: "open" | "returned";
    title: string;
    question: string | null;
  };
  ownerName: string;
  signedIn: boolean;
  claimStatus: "pending" | "approved" | "declined" | null;
  contact: { phone: string; heldAt: string | null } | null;
};

const PANEL = "rounded-2xl bg-white p-5 sm:p-6";

export function ClaimPanel({ item, ownerName, signedIn, claimStatus, contact }: Props) {
  const [state, action, pending] = useActionState(createClaim.bind(null, item.id), {});
  const isFound = item.type === "found";

  if (contact) {
    return (
      <section className={PANEL}>
        <h2 className="display text-2xl">
          {isFound ? `${ownerName} agrees it is yours` : `${ownerName} wants to meet you`}
        </h2>
        {contact.heldAt ? (
          <p className="mt-3">
            <strong>Where it is now:</strong> {contact.heldAt}
          </p>
        ) : null}
        <ContactButtons
          phone={contact.phone}
          text={`Hi ${ownerName}, this is about "${item.title}" (${item.id.toUpperCase()}) on Padà.`}
        />
        <p className="mt-4 text-sm text-muted">
          Meet in daylight somewhere busy. Nobody should ask you to pay to get your own things back.
        </p>
      </section>
    );
  }

  if (item.status === "returned") {
    return (
      <section className={PANEL}>
        <h2 className="display text-2xl">Back where it belongs</h2>
        <p className="mt-2 text-muted">This one has been returned, so the report is closed.</p>
      </section>
    );
  }

  if (claimStatus === "pending") {
    return (
      <section className={PANEL}>
        <h2 className="display flex items-center gap-3 text-2xl">
          <Clock aria-hidden className="size-6 text-adire-600" /> Waiting for {ownerName}
        </h2>
        <p className="mt-2 text-muted">
          Your message was sent. If they say yes, their phone number will appear right here and
          under My reports.
        </p>
      </section>
    );
  }

  if (claimStatus === "declined") {
    return (
      <section className={PANEL}>
        <h2 className="display text-2xl">Not a match this time</h2>
        <p className="mt-2 text-muted">
          {ownerName} did not think this was the one. Post your own report so the right person can
          find you.
        </p>
        <Link
          href={`/report?type=${isFound ? "lost" : "found"}`}
          className={button("primary", "mt-4")}
        >
          Report an item
        </Link>
      </section>
    );
  }

  return (
    <section className={PANEL}>
      <h2 className="display text-2xl">{isFound ? "Is this yours?" : "Have you found this?"}</h2>
      {isFound && item.question ? (
        <p className="mt-3 rounded-lg bg-found/25 px-4 py-3">
          <span className="block text-sm text-muted">{ownerName} asks</span>
          <strong>{item.question}</strong>
        </p>
      ) : (
        <p className="mt-2 text-muted">
          Tell {ownerName} what you have and where you picked it up.
        </p>
      )}

      {signedIn ? (
        <form action={action} className="mt-4 space-y-4">
          <TextArea
            label={isFound ? "Your answer" : "Your message"}
            name="message"
            rows={3}
            maxLength={500}
            required
            error={state.errors?.message}
          />
          <FormError message={state.errors?.form} />
          <button className={button("primary", "w-full sm:w-auto")} disabled={pending}>
            {pending ? "Sending…" : isFound ? "Send my answer" : "Tell them I have it"}
          </button>
          <p className="flex gap-2 text-sm text-muted">
            <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
            Only {ownerName} sees this. If they accept, you will see each other&rsquo;s phone
            numbers.
          </p>
        </form>
      ) : (
        <Link href={`/login?next=/items/${item.id}`} className={button("primary", "mt-5")}>
          Log in to {isFound ? "answer" : "reply"}
        </Link>
      )}
    </section>
  );
}

export function ContactButtons({ phone, text }: { phone: string; text: string }) {
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <a
        href={whatsappLink(phone, text)}
        target="_blank"
        rel="noreferrer"
        className={button("primary")}
      >
        Message on WhatsApp
      </a>
      <a href={`tel:${phone}`} className={button("quiet")}>
        <Phone aria-hidden className="size-4" /> {displayPhone(phone)}
      </a>
    </div>
  );
}
