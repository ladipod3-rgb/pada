import Link from "next/link";
import { button } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 pt-20 text-center">
      <h1 className="display text-4xl md:text-5xl">Even we cannot find this one</h1>
      <p className="mt-4 text-lg text-muted">
        The report may have been deleted after the item got home, or the link is missing a
        character.
      </p>
      <Link href="/browse" className={button("primary", "mt-8")}>
        Browse the board
      </Link>
    </div>
  );
}
