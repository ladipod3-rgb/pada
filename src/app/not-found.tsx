import Link from "next/link";
import { Logo } from "@/components/logo";
import { button } from "@/components/ui";

/** For URLs outside every route, where the site layout does not apply. */
export default function NotFound() {
  return (
    <main className="on-dark grid min-h-dvh place-items-center bg-adire-900 p-6 text-center text-white">
      <div className="max-w-md">
        <Logo />
        <h1 className="display mt-8 text-4xl">Even we cannot find this page</h1>
        <p className="mt-4 text-lg text-adire-200">
          Check the link, or start again from the board.
        </p>
        <Link href="/" className={button("found", "mt-8")}>
          Go home
        </Link>
      </div>
    </main>
  );
}
