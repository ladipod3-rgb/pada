"use client";

import { Printer } from "lucide-react";
import { button } from "@/components/ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={button("primary")}>
      <Printer aria-hidden className="size-4" /> Print or save as PDF
    </button>
  );
}
