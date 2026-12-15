import type { Metadata } from "next";
import { BookingProvider } from "@/components/landing/BookingProvider";
import {
  FaqSection,
  FinalCta,
  LandingFooter,
  LandingHeader,
  LandingHero,
  ProcessSection,
  ResultsSection,
  ReviewsSection,
  ServicesSection,
  StatementSection,
} from "@/components/landing/Landing";
import { siteInfo } from "@/data/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Structured data so Google can show the business (name, phone, area served)
// in search results. Facts come from siteInfo; no ratings (Google ignores
// self-published review stars for local businesses).
const localBusiness = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: siteInfo.name,
  description:
    "Home cleaning, commercial cleaning, Airbnb turnovers and mobile auto detailing in Northern Colorado.",
  url: siteInfo.url,
  telephone: "+1-970-637-5446",
  email: siteInfo.email,
  image: `${siteInfo.url}/images/hero-desktop.jpg`,
  address: {
    "@type": "PostalAddress",
    streetAddress: "3513 Fieldstone Dr",
    addressLocality: "Fort Collins",
    addressRegion: "CO",
    postalCode: "80525",
    addressCountry: "US",
  },
  areaServed: siteInfo.cities.map((city) => ({ "@type": "City", name: `${city}, CO` })),
  sameAs: [siteInfo.instagram, siteInfo.facebook, siteInfo.mapsUrl],
};

export default function HomePage() {
  return (
    <BookingProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusiness).replace(/</g, "\\u003c"),
        }}
      />
      <LandingHeader />
      <main>
        <LandingHero />
        <StatementSection />
        <ServicesSection />
        <ProcessSection />
        <ResultsSection />
        <ReviewsSection />
        <FaqSection />
        <FinalCta />
      </main>
      <LandingFooter />
    </BookingProvider>
  );
}
