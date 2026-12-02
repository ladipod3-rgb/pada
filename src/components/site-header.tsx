import { LogOut } from "lucide-react";
import Link from "next/link";
import { logout } from "@/server/actions/auth";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { button } from "./ui";

const LINKS = [
  { href: "/browse", label: "Browse" },
  { href: "/map", label: "Map" },
  { href: "/places", label: "Halls and theatres" },
];

const LINK_STYLE =
  "rounded-md px-3 py-2 font-medium text-adire-200 transition-colors hover:text-white aria-[current=page]:bg-white/10 aria-[current=page]:text-white";

export function SiteHeader({ user, waiting }: { user: { name: string } | null; waiting: number }) {
  return (
    <header className="on-dark relative z-30 bg-adire-900 text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" aria-label="Padà home" className="rounded">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <NavLink key={link.href} href={link.href} className={LINK_STYLE}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <NavLink href="/dashboard" className={`${LINK_STYLE} hidden md:block`}>
                My reports
                {waiting ? (
                  <span className="ml-2 rounded-full bg-found px-2 py-0.5 text-sm font-bold text-ink">
                    {waiting}
                    <span className="sr-only"> waiting for a reply</span>
                  </span>
                ) : null}
              </NavLink>
              <form action={logout}>
                <button
                  className="grid size-11 place-items-center rounded-md text-adire-200 hover:text-white"
                  aria-label="Log out"
                  title="Log out"
                >
                  <LogOut aria-hidden className="size-5" />
                </button>
              </form>
            </>
          ) : (
            <NavLink href="/login" className={LINK_STYLE}>
              Log in
            </NavLink>
          )}
          <Link href="/report" className={button("found", "max-md:hidden")}>
            Report an item
          </Link>
        </div>
      </div>
    </header>
  );
}
