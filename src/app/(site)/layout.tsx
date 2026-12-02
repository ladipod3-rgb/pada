import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TabBar } from "@/components/tab-bar";
import { isDemo } from "@/db";
import { countWaitingClaims } from "@/server/queries";
import { getUser } from "@/server/session";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  const waiting = user ? await countWaitingClaims(user.id) : 0;

  return (
    <div
      className="flex min-h-dvh flex-col pb-16 md:pb-0"
      // Height of everything above <main>, so the map page can fill exactly what is left.
      style={{ "--chrome": isDemo ? "6.25rem" : "4rem" } as React.CSSProperties}
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {isDemo ? (
        <p className="bg-found px-4 py-2 text-center text-sm font-medium text-ink">
          Demo mode: these reports are samples, and anything you add disappears when the server
          restarts.
        </p>
      ) : null}
      <SiteHeader user={user} waiting={waiting} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <TabBar signedIn={Boolean(user)} waiting={waiting} />
    </div>
  );
}
