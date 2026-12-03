import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old Webflow URLs that no longer exist. Permanent redirects keep any links
  // and search results pointing at them from turning into 404s.
  async redirects() {
    return [
      // The old blog only had unfinished template posts.
      { source: "/blogs", destination: "/", permanent: true },
      { source: "/blog/:path*", destination: "/", permanent: true },
      // Webflow template pages that were published by mistake.
      { source: "/service-template", destination: "/", permanent: true },
      { source: "/city-template", destination: "/", permanent: true },
      { source: "/track", destination: "/", permanent: true },
      // Go High Level calendar pages: booking now starts in the quizzes.
      { source: "/calendar-auto-detailing", destination: "/quiz-auto-detailing", permanent: true },
      { source: "/calendar-property-cleaning", destination: "/quiz-property-cleaning", permanent: true },
      { source: "/calendar-bundles", destination: "/quiz-bundles", permanent: true },
      { source: "/booked-auto-detailing", destination: "/thankyou-auto-detailing", permanent: true },
      { source: "/booked-property-cleaning", destination: "/thankyou-property-cleaning", permanent: true },
      { source: "/booked-bundle", destination: "/thankyou-bundle", permanent: true },
    ];
  },
};

export default nextConfig;
