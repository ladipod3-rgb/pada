"use client";

import { Check, Link2, Share2 } from "lucide-react";
import { useState } from "react";
import { button } from "@/components/ui";

export function ShareButtons({ url, text }: { url: string; text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2500);
  };

  return (
    <>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
        target="_blank"
        rel="noreferrer"
        className={button("quiet")}
      >
        <Share2 aria-hidden className="size-4" /> Share on WhatsApp
      </a>
      <button type="button" onClick={copy} className={button("quiet")} aria-live="polite">
        {status === "copied" ? (
          <Check aria-hidden className="size-4" />
        ) : (
          <Link2 aria-hidden className="size-4" />
        )}
        {status === "copied" ? "Copied" : status === "failed" ? "Could not copy" : "Copy link"}
      </button>
    </>
  );
}
