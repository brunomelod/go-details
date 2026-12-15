import type { Metadata } from "next";
import { GoogleTagManager } from "@next/third-parties/google";
import { Inter, Inter_Tight, Instrument_Serif } from "next/font/google";
import { Providers } from "@/app/providers";
import { PublicChatLoader } from "@/components/integrations/PublicChatLoader";
import { SiteVisitorBridge } from "@/components/site/SiteVisitorBridge";
import { siteImages } from "@/data/site-images";
import { ThemeInitScript } from "@/app/theme-init";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Headings: Inter Tight (free, already used by the old site) replaces the
// Adobe-licensed Halyard Display, so no paid font subscription is needed.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

// Editorial serif used for accent words on the landing page.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// Leonardo's own GTM container (with GA4). Only on production builds so
// local dev doesn't pollute the analytics.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-M5XL4L5T";
const loadGtm = process.env.NODE_ENV === "production" && GTM_ID !== "off";

export const metadata: Metadata = {
  metadataBase: new URL("https://go-details.com"),
  title: {
    default: "Go Details | Premium Cleaning & Auto Detailing",
    template: "%s | Go Details",
  },
  description:
    "Top-rated home cleaning and auto detailing in Fort Collins, CO. Book online in minutes.",
  icons: { icon: siteImages.favicon },
  // Preview card when the link is shared (WhatsApp, Facebook, iMessage...).
  openGraph: {
    type: "website",
    siteName: "Go Details",
    locale: "en_US",
    title: "Go Details | Premium Cleaning & Auto Detailing",
    description:
      "Top-rated home cleaning and auto detailing in Fort Collins, CO. Book online in minutes.",
    images: [{ url: siteImages.heroDesktop }],
  },
  twitter: { card: "summary_large_image" },
  // Same Search Console verification tag as the old Webflow site.
  verification: { google: "7uI5nMGhqDFN1zNcf0gML_iNOtZbwqhCIwqC3LKZdfo" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable} ${instrumentSerif.variable} h-full antialiased`} suppressHydrationWarning>
      {loadGtm && <GoogleTagManager gtmId={GTM_ID} />}
      <body className="min-h-full flex flex-col bg-page text-foreground">
        <ThemeInitScript />
        <Providers>
          {children}
          <SiteVisitorBridge />
          <PublicChatLoader />
        </Providers>
      </body>
    </html>
  );
}
