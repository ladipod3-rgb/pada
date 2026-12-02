import type { PlaceCounts } from "@/server/queries";
import { CampusMap } from "./campus-map";

/** Desktop hero backdrop: the campus bleeding off the right edge, faded behind the headline. */
export function HeroMap({ counts }: { counts: PlaceCounts }) {
  return (
    <CampusMap
      counts={counts}
      hrefFor="browse"
      center={{ x: 560, y: 350 }}
      className="absolute inset-y-0 right-0 left-[42%] hidden [mask-image:linear-gradient(90deg,transparent,#000_16%)] md:block"
    />
  );
}
