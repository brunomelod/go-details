import data from "./site-pages.json";
import type { SitePage } from "./types";

const pages = data as unknown as Record<string, SitePage>;

/** Confirmation pages shown after a booking: reachable, but kept out of search. */
export const noIndexSlugs = new Set([
  "thankyou-auto-detailing",
  "thankyou-property-cleaning",
  "thankyou-bundle",
]);

export function getSitePage(slug: string): SitePage | undefined {
  return pages[slug];
}

export function getSitePageSlugs(): string[] {
  return Object.keys(pages);
}
