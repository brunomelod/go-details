import type { MetadataRoute } from "next";
import { siteInfo } from "@/data/site-info";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Internal demo inbox, not for search engines.
      disallow: ["/dashboard", "/login", "/bot"],
    },
    sitemap: `${siteInfo.url}/sitemap.xml`,
  };
}
