import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { siteInfo } from "@/data/site-info";

/** A paragraph, or a bullet list when given an array. */
export type LegalSection = { title: string; body: (string | string[])[] };

type Props = {
  title: string;
  lastUpdated: string;
  intro?: string;
  sections: LegalSection[];
  /** Shown under the contact details, e.g. a link to the other legal page. */
  footnote?: ReactNode;
};

/** Shared layout for the Privacy Policy and Terms of Service pages. */
export function LegalPage({ title, lastUpdated, intro, sections, footnote }: Props) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
        <h1 className="font-heading text-4xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {lastUpdated}</p>
        {intro ? <p className="mt-6 leading-relaxed text-muted">{intro}</p> : null}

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
          {footnote ? <p className="mt-6 text-sm text-muted">{footnote}</p> : null}
        </section>
      </main>
      <Footer />
    </>
  );
}
