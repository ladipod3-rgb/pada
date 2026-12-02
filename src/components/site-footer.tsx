import Link from "next/link";
import { site } from "@/lib/site";
import { Adire } from "./adire";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="on-dark mt-20 bg-adire-950 text-adire-200">
      <div className="h-10 overflow-hidden">
        <Adire seed="hem-of-the-cloth" category="bag" cell={40} />
      </div>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Logo className="text-white" />
          <p className="mt-4 max-w-sm">
            Padà is Yoruba for &ldquo;come back&rdquo;. That is the whole idea: things lost in Ife
            should find their way home.
          </p>
        </div>
        <nav aria-label="Find and report">
          <ul className="space-y-1">
            {[
              ["/report?type=lost", "I lost something"],
              ["/report?type=found", "I found something"],
              ["/browse", "Browse all reports"],
              ["/browse?view=returned", "Returned items"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-block py-1.5 hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Places">
          <ul className="space-y-1">
            {[
              ["/places#hall", "Halls of residence"],
              ["/places#lecture", "Lecture theatres"],
              ["/places#faculty", "Faculties"],
              ["/map", "Campus map"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-block py-1.5 hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-7xl border-t border-white/10 px-4 py-6 text-sm sm:px-6">
        {site.name} is an independent student project and is not run by Obafemi Awolowo University.
      </p>
    </footer>
  );
}
