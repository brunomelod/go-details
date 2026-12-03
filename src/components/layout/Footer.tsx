import Image from "next/image";
import Link from "next/link";
import { footerNav, siteInfo } from "@/data/site-info";
import { siteImages } from "@/data/site-images";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-elevated">
      <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-zinc-950 p-8 text-white md:flex-row md:items-center md:p-10">
          <div>
            <h2 className="font-heading text-2xl font-semibold md:text-3xl">
              Book Once. We Handle Everything.
            </h2>
            <p className="mt-2 text-zinc-300">
              Home cleaning and auto detailing scheduled, managed, and executed without the
              hassle.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/quiz-intro"
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold uppercase text-accent-fg"
            >
              Book now
            </Link>
            <a
              href={siteInfo.phoneHref}
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-semibold"
            >
              {siteInfo.phone}
            </a>
          </div>
        </div>

        <div className="mt-12 grid gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div className="space-y-4 text-sm">
            <Link href="/">
              <Image
                src={siteImages.logo}
                alt="Go Details"
                width={140}
                height={48}
                className="h-12 w-auto object-contain"
              />
            </Link>
            <address className="space-y-3 not-italic text-muted">
              <a href={siteInfo.mapsUrl} className="block hover:text-accent">
                {siteInfo.address}
              </a>
              <a href={siteInfo.phoneHref} className="block hover:text-accent">
                {siteInfo.phone}
              </a>
              <a href={`mailto:${siteInfo.email}`} className="block hover:text-accent">
                {siteInfo.email}
              </a>
            </address>
            <div className="flex gap-4">
              <a href={siteInfo.instagram} className="text-muted hover:text-accent">
                Instagram
              </a>
              <a href={siteInfo.facebook} className="text-muted hover:text-accent">
                Facebook
              </a>
            </div>
          </div>

          {footerNav.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="text-sm font-semibold uppercase tracking-wide">{col.title}</h3>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-accent">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Go Details. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy-policy" className="hover:text-accent">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="hover:text-accent">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
