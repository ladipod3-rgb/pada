"use client";

import { useEffect } from "react";
import { button } from "@/components/ui";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);

  return (
    <div className="mx-auto max-w-xl px-4 pt-20 text-center">
      <h1 className="display text-4xl">That did not load</h1>
      <p className="mt-4 text-lg text-muted">
        Something went wrong on our side. Your reports are safe, so give it another try.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={button("primary", "mt-8")}
      >
        Try again
      </button>
      {error.digest ? <p className="mt-6 text-sm text-muted">Reference: {error.digest}</p> : null}
    </div>
  );
}
