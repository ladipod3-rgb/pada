import { House, Map, Plus, Search, UserRound, type LucideIcon } from "lucide-react";
import { NavLink } from "./nav-link";

/** Thumb-reach navigation for phones, where most students will be. */
export function TabBar({ signedIn, waiting }: { signedIn: boolean; waiting: number }) {
  const tabs: { href: string; label: string; icon: LucideIcon }[] = [
    { href: "/", label: "Home", icon: House },
    { href: "/browse", label: "Browse", icon: Search },
    { href: "/report", label: "Report", icon: Plus },
    { href: "/map", label: "Map", icon: Map },
    signedIn
      ? { href: "/dashboard", label: "Mine", icon: UserRound }
      : { href: "/login", label: "Log in", icon: UserRound },
  ];

  return (
    <nav
      aria-label="Quick"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-adire-100 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-16 grid-cols-5">
        {tabs.map(({ href, label, icon: Icon }) => {
          const primary = href === "/report";
          return (
            <li key={href}>
              <NavLink
                href={href}
                className="group flex h-full flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted aria-[current=page]:text-adire-700"
              >
                <span
                  className={
                    primary
                      ? "grid h-8 w-12 place-items-center rounded-full bg-found text-ink"
                      : "relative grid h-8 w-12 place-items-center rounded-full group-aria-[current=page]:bg-adire-100"
                  }
                >
                  <Icon aria-hidden className="size-5" strokeWidth={2.2} />
                  {href === "/dashboard" && waiting ? (
                    <span className="absolute top-0 right-1 grid size-4.5 place-items-center rounded-full bg-lost text-[0.7rem] font-bold text-ink">
                      {waiting}
                    </span>
                  ) : null}
                </span>
                {label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
