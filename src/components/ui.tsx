import {
  Backpack,
  BookOpen,
  Headphones,
  IdCard,
  KeyRound,
  Laptop,
  Package,
  Shirt,
  Smartphone,
  Watch,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Category } from "@/data/categories";

const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  id: IdCard,
  phone: Smartphone,
  laptop: Laptop,
  accessory: Headphones,
  keys: KeyRound,
  bag: Backpack,
  books: BookOpen,
  clothing: Shirt,
  jewellery: Watch,
  other: Package,
};

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon aria-hidden className={className} strokeWidth={1.9} />;
}

const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-center font-semibold leading-tight transition-[background-color,transform,border-color] active:translate-y-px disabled:pointer-events-none disabled:opacity-60";

const VARIANTS = {
  primary: "bg-adire-700 text-white hover:bg-adire-800",
  lost: "bg-lost text-ink hover:bg-[#ff6b50]",
  found: "bg-found text-ink hover:bg-[#ffd25e]",
  quiet: "border-[1.5px] border-[#b4bde0] bg-white text-ink hover:border-adire-600",
  danger: "border-[1.5px] border-lost-deep/40 bg-white text-lost-deep hover:border-lost-deep",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** A class helper and not a component, so links and buttons share one look. */
export function button(variant: ButtonVariant = "primary", extra = "") {
  return `${BUTTON} ${VARIANTS[variant]} ${extra}`;
}

const STAMPS = {
  lost: { label: "Lost", className: "bg-lost text-ink" },
  found: { label: "Found", className: "bg-found text-ink" },
  returned: { label: "Returned", className: "bg-returned text-white" },
} as const;

export function stampFor(item: { type: "lost" | "found"; status: "open" | "returned" }) {
  return item.status === "returned" ? "returned" : item.type;
}

export function Stamp({ kind, className = "" }: { kind: keyof typeof STAMPS; className?: string }) {
  const stamp = STAMPS[kind];
  return (
    <span
      className={`display inline-block rounded-[4px] px-2.5 py-1.5 text-sm leading-none tracking-normal ${stamp.className} ${className}`}
    >
      {stamp.label}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-adire-300 px-6 py-14 text-center">
      <p className="display text-2xl">{title}</p>
      {children ? <div className="mx-auto mt-3 max-w-md text-muted">{children}</div> : null}
    </div>
  );
}
