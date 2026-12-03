import Image from "next/image";
import Link from "next/link";
import { AutoPricingTabs } from "@/components/blocks/AutoPricingTabs";
import { CtaRow } from "@/components/blocks/Buttons";
import { ReviewsSection } from "@/components/sections/ReviewsSection";
import { StatsBar } from "@/components/sections/StatsBar";
import type {
  Block,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  HeroBlock,
  PricingBlock,
  ProseBlock,
  QuotesBlock,
  ServiceCardsBlock,
  TestimonialBlock,
} from "@/content/types";
import { siteInfo } from "@/data/site-info";

const container = "mx-auto max-w-6xl px-4 md:px-6";

function SectionHeading({
  tag,
  title,
  text,
  onDark = false,
  as: Tag = "h2",
}: {
  tag?: string | null;
  title?: string | null;
  text?: string | null;
  onDark?: boolean;
  as?: "h1" | "h2";
}) {
  return (
    <>
      {tag && (
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          {tag}
        </p>
      )}
      {title && (
        <Tag
          className={`mt-2 font-heading text-3xl font-semibold leading-tight md:text-4xl ${
            onDark ? "text-white" : ""
          }`}
        >
          {title}
        </Tag>
      )}
      {text && (
        <p className={`mt-3 max-w-2xl ${onDark ? "text-zinc-300" : "text-muted"}`}>
          {text}
        </p>
      )}
    </>
  );
}

function PageHero({ block }: { block: HeroBlock }) {
  return (
    <section className="relative overflow-hidden">
      {block.image && (
        <Image
          src={block.image}
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/35" />
      <div className={`relative ${container} py-24 md:py-32`}>
        <p className="inline-flex items-center gap-2 text-sm text-zinc-300">
          <span className="text-accent">●</span> Proudly serving Northern Colorado
        </p>
        <h1 className="mt-4 max-w-2xl font-heading text-4xl font-semibold leading-tight text-white md:text-6xl">
          {block.title}
        </h1>
        {block.text && <p className="mt-4 max-w-xl text-zinc-300">{block.text}</p>}
        <CtaRow ctas={block.ctas} onDark className="mt-8" />
      </div>
    </section>
  );
}

function FeatureImage({ src, className = "" }: { src: string; className?: string }) {
  if (src.endsWith(".svg")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className={`icon-adapt h-10 w-10 ${className}`} />
    );
  }
  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`}>
      <Image
        src={src}
        alt=""
        fill
        className="object-cover"
        sizes="(max-width: 768px) 100vw, 33vw"
      />
    </div>
  );
}

function Features({ block, asPageTitle = false }: { block: FeaturesBlock; asPageTitle?: boolean }) {
  const dark = block.dark;
  const shortList =
    block.paragraphs.length > 3 && block.paragraphs.every((p) => p.length < 32);
  const hasPhotoItems = block.items.some((i) => i.image && !i.image.endsWith(".svg"));
  const sideImage = !hasPhotoItems && block.items.length <= 4 ? block.images[0] : undefined;
  const gallery = block.images.length > 2 && !sideImage ? block.images : [];

  // A block that is only a picture (e.g. the gift card banner).
  if (!block.title && !block.items.length && block.images.length === 1) {
    return (
      <section className={`${container} pt-10`}>
        <FeatureImage src={block.images[0]} className="aspect-[21/9] w-full" />
      </section>
    );
  }

  return (
    <section className={dark ? "bg-zinc-950 py-16 text-white" : "py-16"}>
      <div className={container}>
        <div className={sideImage ? "grid items-center gap-10 md:grid-cols-2" : ""}>
          <div>
            <SectionHeading
              tag={block.tag}
              title={block.title}
              onDark={dark}
              as={asPageTitle ? "h1" : "h2"}
            />
            {!shortList &&
              block.paragraphs.map((p) => (
                <p
                  key={p}
                  className={`mt-4 max-w-3xl leading-relaxed ${dark ? "text-zinc-300" : "text-muted"}`}
                >
                  {p}
                </p>
              ))}
            {shortList && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {block.paragraphs.map((p) => (
                  <li
                    key={p}
                    className="rounded-full border border-border px-4 py-2 text-sm capitalize"
                  >
                    {p}
                  </li>
                ))}
              </ul>
            )}

            {block.items.length > 0 && (
              <div
                className={`mt-8 grid gap-5 ${
                  sideImage ? "" : block.items.length > 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-3"
                }`}
              >
                {block.items.map((item) => (
                  <article
                    key={item.title + item.text}
                    className={`rounded-2xl border p-6 ${
                      dark ? "border-white/10 bg-white/5" : "border-border bg-card"
                    }`}
                  >
                    {item.image && (
                      <FeatureImage
                        src={item.image}
                        className={item.image.endsWith(".svg") ? "mb-4" : "mb-5 aspect-[4/3] w-full"}
                      />
                    )}
                    <h3 className="text-lg font-semibold">{item.title}</h3>
                    {item.subtitle && (
                      <p className="mt-1 text-sm font-medium text-accent">{item.subtitle}</p>
                    )}
                    {item.text && (
                      <p className={`mt-2 text-sm leading-relaxed ${dark ? "text-zinc-300" : "text-muted"}`}>
                        {item.text}
                      </p>
                    )}
                    {item.bullets.length > 0 && (
                      <ul className={`mt-3 space-y-1.5 text-sm ${dark ? "text-zinc-300" : "text-muted"}`}>
                        {item.bullets.map((b) => (
                          <li key={b} className="flex gap-2">
                            <span aria-hidden className="text-accent">
                              ✓
                            </span>
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.href && (
                      <Link href={item.href} className="mt-3 inline-block text-sm font-semibold text-accent">
                        Learn more →
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            )}
            <CtaRow ctas={block.ctas} onDark={dark} className="mt-8" />
          </div>
          {sideImage && <FeatureImage src={sideImage} className="aspect-[4/5] w-full" />}
        </div>

        {gallery.length > 0 && (
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {gallery.map((src) => (
              <FeatureImage key={src} src={src} className="aspect-square w-full" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Pricing({ block }: { block: PricingBlock }) {
  return (
    <section className="bg-elevated py-16">
      <div className={container}>
        <SectionHeading tag={block.tag} title={block.title} text={block.text} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {block.plans.map((plan) => (
            <article
              key={plan.title}
              className={`relative flex flex-col rounded-2xl border p-6 ${
                plan.featured ? "border-accent bg-zinc-950 text-white" : "border-border bg-card"
              }`}
            >
              {plan.featured && (
                <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase text-accent-fg">
                  Most popular
                </span>
              )}
              <h3 className="text-xl font-semibold">{plan.title}</h3>
              {plan.subtitle && (
                <p className="mt-1 text-sm font-medium text-accent">{plan.subtitle}</p>
              )}
              <ul className={`mt-4 flex-1 space-y-2 text-sm ${plan.featured ? "text-zinc-300" : "text-muted"}`}>
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span aria-hidden className="text-accent">
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              {plan.price && <p className="mt-6 text-2xl font-semibold">{plan.price}</p>}
              {plan.cta && (
                <Link
                  href={plan.cta.href}
                  className={`mt-4 rounded-full px-5 py-2.5 text-center text-sm font-semibold uppercase ${
                    plan.featured
                      ? "bg-accent text-accent-fg"
                      : "border border-border hover:border-accent hover:text-accent"
                  }`}
                >
                  {plan.cta.label}
                </Link>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ block, asPageTitle }: { block: FaqBlock; asPageTitle: boolean }) {
  return (
    <section className="py-16">
      <div className={`${container} grid gap-10 md:grid-cols-[0.8fr_1.2fr]`}>
        <div>
          <SectionHeading
            title={block.title}
            text={block.text}
            as={asPageTitle ? "h1" : "h2"}
          />
          <CtaRow ctas={block.ctas} className="mt-6" />
        </div>
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {block.items.map((item) => (
            <details key={item.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {item.q}
                <span
                  aria-hidden
                  className="text-xl text-accent transition group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceCards({ block }: { block: ServiceCardsBlock }) {
  return (
    <section className="py-16">
      <div className={container}>
        <SectionHeading tag={block.tag} title={block.title} text={block.text} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {block.cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="group overflow-hidden rounded-2xl border border-border bg-card"
            >
              {card.image && (
                <div className="relative h-52 overflow-hidden">
                  <Image
                    src={card.image}
                    alt=""
                    fill
                    className="object-cover transition duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
              )}
              <div className="p-5">
                <h3 className="text-lg font-semibold">{card.title}</h3>
                {card.text && (
                  <p className="mt-2 line-clamp-3 text-sm text-muted">{card.text}</p>
                )}
                <span className="mt-3 inline-block text-sm font-semibold text-accent">
                  Learn more →
                </span>
              </div>
            </Link>
          ))}
        </div>
        <CtaRow ctas={block.ctas} className="mt-8" />
      </div>
    </section>
  );
}

function CtaSection({ block }: { block: CtaBlock }) {
  return (
    <section className="py-8">
      <div className={container}>
        <div className="relative overflow-hidden rounded-2xl">
          {block.image && (
            <Image src={block.image} alt="" fill className="object-cover" sizes="100vw" />
          )}
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative flex min-h-[280px] flex-col justify-center p-8 md:p-12">
            <h2 className="max-w-lg font-heading text-3xl font-semibold text-white">
              {block.title}
            </h2>
            {block.text && <p className="mt-2 max-w-md text-zinc-200">{block.text}</p>}
            <CtaRow ctas={block.ctas} onDark className="mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonial({ block }: { block: TestimonialBlock }) {
  return (
    <section className="bg-zinc-950 py-16 text-white">
      <figure className={`${container} max-w-4xl text-center`}>
        <blockquote className="font-heading text-2xl font-medium leading-snug md:text-3xl">
          &ldquo;{block.quote}&rdquo;
        </blockquote>
        {block.author && (
          <figcaption className="mt-6 text-accent">{block.author}</figcaption>
        )}
      </figure>
    </section>
  );
}

function Quotes({ block }: { block: QuotesBlock }) {
  return (
    <section className="py-16">
      <div className={`${container} grid items-center gap-10 md:grid-cols-2`}>
        <figure>
          <blockquote className="font-heading text-2xl font-medium leading-snug">
            &ldquo;{block.quotes[0]}&rdquo;
          </blockquote>
          {block.authors[0] && (
            <figcaption className="mt-4 text-accent">{block.authors[0]}</figcaption>
          )}
        </figure>
        {block.images[0] && (
          <FeatureImage src={block.images[0]} className="aspect-[4/3] w-full" />
        )}
      </div>
    </section>
  );
}

function ServiceArea({ title }: { title: string }) {
  return (
    <section className="bg-elevated py-16">
      <div className={`${container} text-center`}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Northern Colorado&apos;s best
        </p>
        <h2 className="mt-2 font-heading text-3xl font-semibold md:text-4xl">{title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          Professional cleaning and detailing across Northern Colorado, right to your
          doorstep.
        </p>
        <ul className="mt-8 flex flex-wrap justify-center gap-3">
          {siteInfo.cities.map((city) => (
            <li
              key={city}
              className="rounded-full border border-border bg-card px-5 py-2 text-sm font-medium"
            >
              {city}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Prose({ block }: { block: ProseBlock }) {
  return (
    <section className="py-16">
      <div className={`${container} max-w-3xl`}>
        {block.content.map((c, i) => {
          if (c.tag === "h1")
            return (
              <h1 key={i} className="font-heading text-4xl font-semibold">
                {c.text}
              </h1>
            );
          if (c.tag === "h2")
            return (
              <h2 key={i} className="mt-10 text-2xl font-semibold">
                {c.text}
              </h2>
            );
          if (c.tag === "h3")
            return (
              <h3 key={i} className="mt-6 text-lg font-semibold">
                {c.text}
              </h3>
            );
          return (
            <p key={i} className="mt-4 leading-relaxed text-muted">
              {c.text}
            </p>
          );
        })}
      </div>
    </section>
  );
}

/** Index of the block whose heading should be the page's h1, when no hero provides one. */
export function pageTitleIndex(blocks: Block[]): number {
  if (blocks.some((b) => b.type === "hero" || b.type === "prose")) return -1;
  return blocks.findIndex(
    (b) => b.type === "faq" || (b.type === "features" && Boolean(b.title)),
  );
}

export function PageBlocks({ blocks }: { blocks: Block[] }) {
  const h1Index = pageTitleIndex(blocks);

  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "hero":
            return <PageHero key={i} block={block} />;
          case "stats":
            return <StatsBar key={i} />;
          case "features":
            return <Features key={i} block={block} asPageTitle={i === h1Index} />;
          case "pricing":
            return <Pricing key={i} block={block} />;
          case "autoPricing":
            return <AutoPricingTabs key={i} block={block} />;
          case "faq":
            return <Faq key={i} block={block} asPageTitle={i === h1Index} />;
          case "serviceCards":
            return <ServiceCards key={i} block={block} />;
          case "cta":
            return <CtaSection key={i} block={block} />;
          case "testimonial":
            return <Testimonial key={i} block={block} />;
          case "quotes":
            return <Quotes key={i} block={block} />;
          case "reviews":
            return <ReviewsSection key={i} />;
          case "serviceArea":
            return <ServiceArea key={i} title={block.title} />;
          case "prose":
            return <Prose key={i} block={block} />;
        }
      })}
    </>
  );
}
