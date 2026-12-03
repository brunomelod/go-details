import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { siteInfo } from "@/data/site-info";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Go Details collects, uses and protects the information you share when you book home cleaning or auto detailing, including text message (SMS) communications.",
  alternates: { canonical: "/privacy-policy" },
};

const LAST_UPDATED = "December 3, 2026";

type Section = { title: string; body: (string | string[])[] };

/*
 * Written for Go Details' actual practices (online quotes, Jobber for
 * scheduling and payments, SMS updates). The SMS section follows the
 * wording carriers expect for A2P 10DLC registration.
 * Not legal advice: the owner should review it before publishing.
 */
const sections: Section[] = [
  {
    title: "Who we are",
    body: [
      `Go Details ("Go Details", "we", "us") provides residential cleaning, commercial cleaning, short-term rental turnover cleaning and mobile auto detailing in Northern Colorado. This policy explains what information we collect through ${siteInfo.url.replace("https://", "")} and when you book or communicate with us, how we use it, and the choices you have.`,
    ],
  },
  {
    title: "Information we collect",
    body: [
      "Information you give us when you request a quote, book a service, contact us or apply for a job:",
      [
        "Contact details: name, phone number, email address and service address.",
        "Service details: type of service, property size, cleaning frequency, vehicle type, access instructions and any notes you add.",
        "Messages you send us by text, email, phone or the chat on our website.",
        "Payment information, which is entered directly into our payment processor. We do not store full card numbers on our website.",
      ],
      "Information collected automatically when you visit the website, such as your browser type, device, pages visited and the site that referred you. We collect this through cookies and similar technologies described below.",
    ],
  },
  {
    title: "How we use your information",
    body: [
      [
        "To give you a quote and schedule, perform and follow up on the services you request.",
        "To send appointment confirmations, reminders, arrival updates, invoices and receipts.",
        "To answer your questions and provide customer support.",
        "To process payments and deposits.",
        "To improve our services and website and to understand how visitors use it.",
        "To send occasional offers, only if you have agreed to receive them. You can opt out at any time.",
        "To comply with legal obligations and protect our rights.",
      ],
    ],
  },
  {
    title: "Text messages (SMS)",
    body: [
      "When you give us your mobile number and agree to be contacted, for example by booking a service or texting us, you consent to receive text messages from Go Details about your quote, appointments, service updates, billing and customer support.",
      [
        "Message frequency varies depending on your bookings and conversations.",
        "Message and data rates may apply.",
        "Reply STOP at any time to stop receiving messages. Reply HELP for help, or contact us using the details below.",
        "Consent to receive text messages is not a condition of purchasing any service.",
      ],
      "No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Text messaging originator opt-in data and consent will not be shared with any third parties. Mobile information is only shared with the service providers that deliver our messages on our behalf.",
    ],
  },
  {
    title: "How we share information",
    body: [
      "We do not sell your personal information. We share it only as needed to run our business:",
      [
        "With service providers that work on our behalf, such as our scheduling and invoicing software, payment processor, text message and email providers, website hosting and analytics. They may use your information only to provide services to us.",
        "With members of our team who need it to perform your service.",
        "When required by law, or to protect the safety, rights or property of our customers, our team or Go Details.",
        "In connection with a sale or reorganization of our business, subject to this policy.",
      ],
    ],
  },
  {
    title: "Cookies and analytics",
    body: [
      "Our website uses cookies and similar technologies to remember your preferences (such as light or dark mode), and may use analytics tools such as Google Analytics to measure how the site is used. You can block or delete cookies in your browser settings. Some parts of the site may not work as expected without them.",
    ],
  },
  {
    title: "How long we keep information",
    body: [
      "We keep your information for as long as you are a customer and afterwards for as long as needed for the purposes described in this policy, such as keeping service and tax records, resolving disputes and enforcing our agreements.",
    ],
  },
  {
    title: "How we protect information",
    body: [
      "We use reasonable administrative, technical and physical safeguards to protect your information. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.",
    ],
  },
  {
    title: "Your choices and rights",
    body: [
      "You can ask us to access, correct or delete the personal information we hold about you, or to stop sending you marketing messages, by contacting us using the details below. We will respond within a reasonable time and may need to verify your identity. Some information may be kept where the law requires it.",
    ],
  },
  {
    title: "Children's privacy",
    body: [
      "Our services and website are intended for adults. We do not knowingly collect personal information from children under 13.",
    ],
  },
  {
    title: "Changes to this policy",
    body: [
      "We may update this policy from time to time. When we do, we will change the \"Last updated\" date at the top of this page.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
        <h1 className="font-heading text-4xl font-semibold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {LAST_UPDATED}</p>

        {sections.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="text-2xl font-semibold">{section.title}</h2>
            {section.body.map((part, i) =>
              Array.isArray(part) ? (
                <ul key={i} className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
                  {part.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={i} className="mt-4 leading-relaxed text-muted">
                  {part}
                </p>
              ),
            )}
          </section>
        ))}

        <section className="mt-10">
          <h2 className="text-2xl font-semibold">Contact us</h2>
          <address className="mt-4 space-y-1 not-italic leading-relaxed text-muted">
            <p>Go Details</p>
            <p>{siteInfo.address}</p>
            <p>
              Phone: <a href={siteInfo.phoneHref} className="text-accent">{siteInfo.phone}</a>
            </p>
            <p>
              Email: <a href={`mailto:${siteInfo.email}`} className="text-accent">{siteInfo.email}</a>
            </p>
          </address>
          <p className="mt-6 text-sm text-muted">
            See also our <Link href="/terms-of-service" className="text-accent">Terms of Service</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
