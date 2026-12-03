import type { MetadataRoute } from "next";
import { getSitePageSlugs, noIndexSlugs } from "@/content/pages";
import { siteInfo } from "@/data/site-info";

// Pages with their own route (not generated from site-pages.json).
const ownRoutePages = [
  "privacy-policy",
  "terms-of-service",
  "quiz-intro",
  "quiz-property-cleaning",
  "quiz-commercial-cleaning",
  "quiz-auto-detailing",
  "quiz-bundles",
];

const highPriority = new Set([
  "residential-cleaning",
  "home-cleaning",
  "airbnb-turnover-service",
  "commercial-cleaning",
  "move-in-move-out-cleaning",
]);

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = getSitePageSlugs().filter((slug) => !noIndexSlugs.has(slug));

  return [
    { url: siteInfo.url, changeFrequency: "weekly", priority: 1 },
    ...pages.map((slug) => ({
      url: `${siteInfo.url}/${slug}`,
      changeFrequency: "monthly" as const,
      priority: highPriority.has(slug) ? 0.9 : 0.7,
    })),
    ...ownRoutePages.map((slug) => ({
      url: `${siteInfo.url}/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
