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

export default function HomePage() {
  return (
    <BookingProvider>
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
