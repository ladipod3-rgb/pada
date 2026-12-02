/** Everything you would change to rename or re-home the app. */
export const site = {
  name: "Padà",
  tagline: "Lost and found for Great Ife",
  description:
    "Report, search and return lost items across Obafemi Awolowo University, from the halls of residence to every lecture theatre.",
  codePrefix: "pd",
} as const;

export function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
