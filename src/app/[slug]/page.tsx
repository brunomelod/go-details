import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBlocks, pageTitleIndex } from "@/components/blocks/PageBlocks";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSitePage, getSitePageSlugs, noIndexSlugs } from "@/content/pages";

// Only the pages migrated from the old site exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getSitePageSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata(
  props: PageProps<"/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const page = getSitePage(slug);
  if (!page) return {};

  // The layout adds " | Go Details" unless the title already names the brand.
  const title = page.title.includes("Go Details") ? { absolute: page.title } : page.title;

  return {
    title,
    description: page.description ?? undefined,
    alternates: { canonical: `/${slug}` },
    openGraph: {
      title: page.title,
      description: page.description ?? undefined,
      url: `/${slug}`,
      images: page.ogImage ? [page.ogImage] : undefined,
    },
    robots: noIndexSlugs.has(slug) ? { index: false, follow: true } : undefined,
  };
}

export default async function SitePage(props: PageProps<"/[slug]">) {
  const { slug } = await props.params;
  const page = getSitePage(slug);
  if (!page) notFound();

  const needsTitle = pageTitleIndex(page.blocks) === -1 &&
    !page.blocks.some((b) => b.type === "hero" || b.type === "prose");

  return (
    <>
      <Header />
      <main>
        {needsTitle && (
          <h1 className="mx-auto max-w-6xl px-4 pt-16 font-heading text-4xl font-semibold md:px-6">
            Thank you!
          </h1>
        )}
        <PageBlocks blocks={page.blocks} />
      </main>
      <Footer />
    </>
  );
}
