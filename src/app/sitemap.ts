import type { MetadataRoute } from "next";
import { PLACES } from "@/data/places";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/browse", "/map", "/places", ...PLACES.map(({ slug }) => `/places/${slug}`)];
  return pages.map((path) => ({ url: `${siteUrl()}${path}` }));
}
