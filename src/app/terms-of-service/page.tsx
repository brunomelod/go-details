import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { siteInfo } from "@/data/site-info";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms that apply when you book home cleaning, short-term rental cleaning, commercial cleaning or mobile auto detailing with Go Details in Northern Colorado.",
  alternates: { canonical: "/terms-of-service" },
};

const LAST_UPDATED = "December 3, 2026";

/*
 * Written around what the site already promises (satisfaction guarantee,
 * insured team, arrive fully equipped, no need to be home, gift cards).
 * Policies the site never stated, such as cancellation fees, defer to the
 * quote or booking confirmation instead of inventing numbers.
 * Not legal advice: the owner should review it before publishing.
 */
const sections: LegalSection[] = [
  {
    title: "About these terms",
    body: [
      `These Terms of Service ("Terms") apply when you request a quote, book or receive a service from Go Details ("Go Details", "we", "us"), or use ${siteInfo.url.replace("https://", "")}. By booking a service you agree to these Terms. If anything in your written quote or booking confirmation differs from these Terms, the quote or confirmation applies for that booking.`,
    ],
  },
  {
    title: "Our services",
    body: [
      "We provide residential cleaning, move-in and move-out cleaning, short-term rental turnover cleaning, commercial cleaning and mobile auto detailing in Fort Collins and surrounding Northern Colorado communities. What is included in each service is described on our website and in your quote. Work outside that scope, such as add-on services, is quoted and charged separately.",
    ],
  },
  {
    title: "Quotes and pricing",
    body: [
      "Online prices and instant quotes are estimates based on the information you provide, such as property size, vehicle type and condition. If the job on site is significantly different (for example heavy soiling, pet hair, biohazards or extra rooms), we will explain the difference and confirm a new price with you before doing the extra work. You can decline the additional work.",
    ],
  },
  {
    title: "Booking, rescheduling and cancellations",
    body: [
      [
        "A booking is confirmed when you receive a confirmation from us by text or email.",
        "Arrival times are windows, not exact times. Traffic, weather and earlier jobs can affect them, and we will keep you updated.",
        "If you need to reschedule or cancel, please let us know as early as possible. Any late cancellation or lockout fee, deposit or rescheduling rule that applies is stated in your quote or booking confirmation.",
        "We may reschedule because of unsafe weather, illness or other circumstances outside our control. When that happens we will contact you to find a new time, and you will not be charged for the missed appointment.",
      ],
    ],
  },
  {
    title: "Recurring services",
    body: [
      "Recurring cleanings and maintenance details are scheduled at the frequency you choose and are charged per visit at your recurring rate. You can pause, change or stop a recurring plan at any time by contacting us before your next scheduled visit.",
    ],
  },
  {
    title: "Access, utilities and preparation",
    body: [
      [
        "You do not need to be home as long as we have clear access instructions. You are responsible for giving us safe access to the property or vehicle at the scheduled time.",
        "We arrive fully equipped. If a specific service needs water or electricity on site, we will tell you in advance.",
        "Please secure pets, and put away valuables, cash, jewelry and fragile or sentimental items. For auto detailing, remove personal belongings from the vehicle.",
        "Tell us in advance about any surfaces, materials or areas that need special care or should not be cleaned.",
        "We do not move heavy furniture or appliances, clean biohazards, or work in conditions we consider unsafe for our team. In those cases we may stop or limit the service.",
      ],
    ],
  },
  {
    title: "Payment",
    body: [
      "Payment is due when the service is completed unless your quote says otherwise. We accept the payment methods shown on your invoice, which is sent through our scheduling and invoicing software. Unpaid invoices may delay future bookings.",
    ],
  },
  {
    title: "Satisfaction guarantee",
    body: [
      "We stand behind our work. If something is not right, contact us within 24 hours of your cleaning or detail, with photos if possible, and we will come back to fix the areas in question at no extra cost. Because we always want the chance to make it right first, refunds are considered only after a re-service has been offered.",
    ],
  },
  {
    title: "Damage and liability",
    body: [
      "Our team is trained and fully insured. If you believe something was damaged during a service, tell us within 24 hours so we can review it. We will repair, replace or reimburse damage caused by our negligence, up to the reasonable value of the item.",
      "We are not responsible for normal wear, items that were already damaged, loose or improperly installed, pre-existing paint, upholstery or surface defects, or results that depend on the age or condition of the surface. Our total liability for any service is limited to the amount you paid for it, except where the law does not allow this limit.",
    ],
  },
  {
    title: "Gift cards",
    body: [
      "Gift cards can be used toward eligible Go Details services in Northern Colorado. They cannot be exchanged for cash except where required by law. Treat a gift card like cash: we are not responsible for lost or stolen cards.",
    ],
  },
  {
    title: "Communications",
    body: [
      "By booking, you agree that we may contact you by phone, text message and email about your quote, appointments, service updates, billing and support. Marketing messages are sent only with your consent. Reply STOP to stop text messages at any time. Our Privacy Policy explains how we handle your information.",
    ],
  },
  {
    title: "Photos",
    body: [
      "We may take before and after photos to document our work and quality. We will not share photos that show your address, license plate, people or personal items without your permission.",
    ],
  },
  {
    title: "Our team",
    body: [
      "To protect our team and our customers, please do not hire Go Details team members directly for private work while they work with us, or within 12 months after the last service they performed for you.",
    ],
  },
  {
    title: "Website",
    body: [
      "The content on our website, including text, photos and logos, belongs to Go Details and may not be copied without permission. We try to keep prices and service details accurate, but the website may contain errors and can change without notice.",
    ],
  },
  {
    title: "Governing law",
    body: [
      "These Terms are governed by the laws of the State of Colorado. If we have a disagreement, we will first try to resolve it informally by talking with you. If that does not work, it will be handled in the courts of Larimer County, Colorado.",
    ],
  },
  {
    title: "Changes to these terms",
    body: [
      "We may update these Terms from time to time. The version published on this page when you book applies to that booking.",
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPage
      title="Terms of Service"
      lastUpdated={LAST_UPDATED}
      sections={sections}
      footnote={
        <>
          See also our <Link href="/privacy-policy" className="text-accent">Privacy Policy</Link>.
        </>
      }
    />
  );
}
