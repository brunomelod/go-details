import Image from "next/image";
import Link from "next/link";
import { GoogleLogo } from "@/components/icons/GoogleLogo";
import { StarIcon } from "@/components/icons/StarIcon";
import { BookButton } from "@/components/landing/BookingProvider";
import { HeroWipe } from "@/components/landing/HeroWipe";
import { ResultsGallery } from "@/components/landing/ResultsGallery";
import { ServicesShowcase } from "@/components/landing/ServicesShowcase";
import sitePages from "@/content/site-pages.json";
import { googleReviews } from "@/data/reviews";
import { siteInfo } from "@/data/site-info";

/* ---------- shared bits ---------- */

const ctaPrimary =
  "group inline-flex items-center gap-3 rounded-full bg-gd-yellow py-2 pl-6 pr-2 text-[0.95rem] font-semibold text-gd-ink shadow-[0_10px_40px_-10px_rgba(247,198,2,0.6)] transition hover:shadow-[0_14px_50px_-8px_rgba(247,198,2,0.8)]";

function Arrow({ dark = true }: { dark?: boolean }) {
  return (
    <span
      className={`grid h-10 w-10 place-items-center rounded-full transition group-hover:translate-x-0.5 ${dark ? "bg-gd-ink text-white" : "bg-white text-gd-ink"}`}
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 10h12m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Kicker({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p
      className={`flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.3em] ${light ? "text-white/55" : "text-gd-ink/50"}`}
    >
      <span className={`h-px w-8 ${light ? "bg-gd-yellow" : "bg-gd-blue"}`} />
      {children}
    </p>
  );
}

function Stars({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span className="flex gap-0.5 text-gd-yellow">
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon key={i} className={className} />
      ))}
    </span>
  );
}

function Serif({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`font-serif font-normal italic tracking-normal ${className}`}>{children}</span>;
}

/* ---------- header ---------- */

export function LandingHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 md:px-6 md:pt-5">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full border border-white/10 bg-gd-ink/85 py-1.5 pl-3 pr-1.5 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.6)] backdrop-blur-xl">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image src="/images/logo.avif" alt="Go Details" width={120} height={48} priority className="h-11 w-auto" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 text-sm text-white/65 md:flex">
          {[
            ["Services", "#services"],
            ["How it works", "#process"],
            ["Results", "#results"],
            ["Reviews", "#reviews"],
            ["FAQ", "#faq"],
          ].map(([l, h]) => (
            <a key={h} href={h} className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white">
              {l}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href={siteInfo.phoneHref} className="hidden whitespace-nowrap px-3 text-sm text-white/70 hover:text-white xl:inline">
            {siteInfo.phone}
          </a>
          <BookButton className="rounded-full bg-gd-yellow px-5 py-2.5 text-sm font-semibold text-gd-ink transition hover:brightness-105">
            Book now
          </BookButton>
        </div>
      </div>
    </header>
  );
}

/* ---------- hero ---------- */

const MARQUEE = [
  "Auto Detailing",
  "Home Cleaning",
  "Commercial Cleaning",
  "Airbnb Turnovers",
  "Move-In / Move-Out",
  "Fort Collins",
  "Windsor",
  "Timnath",
  "Loveland",
  "Wellington",
];

export function LandingHero() {
  return (
    <section className="relative isolate flex min-h-[100svh] touch-pan-y flex-col overflow-hidden bg-gd-ink text-white">
      <HeroWipe />
      {/* legibility: dark on the text side, light touch on the photo side */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-[5] bg-gradient-to-t from-gd-ink via-gd-ink/70 to-gd-ink/10 md:bg-[linear-gradient(90deg,var(--color-gd-ink)_30%,rgb(5_8_26/0.6)_45%,transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-[5] h-40 bg-gradient-to-b from-gd-ink/80 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-[5] h-48 bg-gradient-to-t from-gd-ink to-transparent" />

      <div className="pointer-events-none mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-12 pt-[42svh] md:justify-center md:px-8 md:pb-16 md:pt-36">
        <div className="max-w-2xl [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          <p className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-gd-ink/40 px-3.5 py-1.5 text-xs text-white/75 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Now booking · Fort Collins &amp; Northern Colorado
          </p>

          <h1 className="font-heading text-[clamp(3.2rem,8vw,7rem)] font-semibold leading-[0.9] tracking-[-0.045em] [text-shadow:0_4px_40px_rgba(5,8,26,0.5)]">
            Every detail,
            <br />
            <Serif className="text-gd-yellow">handled.</Serif>
          </h1>

          <p className="mt-7 max-w-md text-lg leading-relaxed text-white/75">
            Mobile auto detailing and home cleaning that comes to your driveway
            or doorstep. Booked in two minutes.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-6">
            <BookButton className={ctaPrimary}>
              Choose a service
              <Arrow />
            </BookButton>
            <a href="#services" className="group inline-flex items-center gap-2 text-sm font-medium text-white/80 hover:text-white">
              Explore services
              <span className="transition group-hover:translate-y-0.5">↓</span>
            </a>
          </div>
        </div>
      </div>

      {/* Google tag */}
      <div className="pointer-events-none absolute bottom-24 right-5 hidden items-center gap-3 rounded-2xl bg-white px-4 py-3 text-gd-ink shadow-2xl md:right-8 md:flex">
        <GoogleLogo className="h-7 w-7" />
        <div>
          <Stars className="h-3 w-3" />
          <p className="mt-0.5 text-xs font-semibold">160+ five-star reviews</p>
        </div>
      </div>

      <div className="relative border-t border-white/10 bg-gd-ink/70 py-4 backdrop-blur">
        <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <div className="marquee-left flex shrink-0 gap-10 pr-10" style={{ animationDuration: "40s" }}>
            {[...MARQUEE, ...MARQUEE].map((t, i) => (
              <span key={i} className="flex items-center gap-10 whitespace-nowrap text-sm uppercase tracking-[0.25em] text-white/45">
                {t}
                <span className="text-gd-yellow">✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- statement ---------- */

function InlinePhoto({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="relative mx-1 inline-block h-[0.82em] w-[1.9em] -rotate-2 overflow-hidden rounded-full align-[-0.08em] shadow-lg ring-4 ring-white">
      <Image src={src} alt={alt} fill sizes="200px" className="object-cover" />
    </span>
  );
}

export function StatementSection() {
  const pillars = [
    ["Easy online booking", "Pick a time online. No credit card required upfront."],
    ["Transparent pricing", "Clear prices for your vehicle or home. No hidden fees."],
    ["Insured & vetted", "Trained, background-checked and fully insured team."],
    ["English & Español", "Friendly, professional service in both languages."],
  ];
  return (
    <section className="bg-gd-paper py-24 text-gd-ink md:py-36">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Kicker>The Go Details standard</Kicker>
        <p className="mt-8 max-w-5xl font-heading text-[clamp(2rem,4.6vw,4.2rem)] font-medium leading-[1.08] tracking-[-0.035em]">
          We come to your driveway
          <InlinePhoto src="/images/inline-headlight-charger.webp" alt="Glossy blue Dodge Charger headlight after a detail" />
          or your doorstep
          <InlinePhoto src="/images/inline-kitchen-sink.webp" alt="Spotless kitchen sink and counter" />
          and leave it <Serif className="text-gd-blue">better than new.</Serif>
        </p>

        <div className="mt-20 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map(([t, d], i) => (
            <div key={t} className="border-t border-gd-ink/15 pt-6">
              <span className="font-serif text-xl italic text-gd-blue">0{i + 1}</span>
              <h3 className="mt-3 font-heading text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-gd-ink/60">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- services ---------- */

export function ServicesSection() {
  return (
    <section id="services" className="gd-grain relative scroll-mt-24 bg-gd-ink py-24 text-white md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker light>Services</Kicker>
            <h2 className="mt-5 font-heading text-5xl font-semibold tracking-[-0.04em] md:text-7xl">
              Choose your <Serif className="text-gd-yellow">service.</Serif>
            </h2>
          </div>
          <p className="max-w-sm text-white/55">
            Four ways we take care of you. Tap one to book. Pricing is upfront,
            and you pick the time.
          </p>
        </div>
        <ServicesShowcase />
      </div>
    </section>
  );
}

/* ---------- process ---------- */

export function ProcessSection() {
  const steps = [
    ["Choose", "Pick auto, home, commercial or a bundle and answer a few quick questions."],
    ["Schedule", "See open arrival windows and grab the one that fits your day."],
    ["Relax", "Our team arrives with everything needed. You come back to spotless."],
  ];
  return (
    <section id="process" className="scroll-mt-24 bg-gd-paper py-24 text-gd-ink md:py-32">
      <div className="mx-auto grid max-w-7xl gap-16 px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Kicker>How it works</Kicker>
          <h2 className="mt-5 font-heading text-5xl font-semibold tracking-[-0.04em] md:text-6xl">
            Booked in two minutes.
            <br />
            <Serif className="text-gd-blue">Clean in a few hours.</Serif>
          </h2>
          <div className="mt-10">
            <BookButton className={ctaPrimary}>
              Start booking
              <Arrow />
            </BookButton>
          </div>
        </div>

        <ol>
          {steps.map(([t, d], i) => (
            <li
              key={t}
              className="group grid grid-cols-[auto_1fr] gap-8 border-t border-gd-ink/15 py-10 last:border-b"
            >
              <span className="w-16 font-serif text-7xl italic leading-none text-gd-ink/15 transition group-hover:text-gd-blue md:w-20 md:text-8xl">
                {i + 1}
              </span>
              <div className="pt-2">
                <h3 className="font-heading text-3xl font-semibold tracking-tight">{t}</h3>
                <p className="mt-3 max-w-md text-lg leading-relaxed text-gd-ink/60">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- results ---------- */

export function ResultsSection() {
  return (
    <section id="results" className="gd-grain relative scroll-mt-24 bg-gd-navy py-24 text-white md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker light>Results</Kicker>
            <h2 className="mt-5 font-heading text-5xl font-semibold tracking-[-0.04em] md:text-7xl">
              Proof is in <Serif className="text-gd-yellow">the finish.</Serif>
            </h2>
          </div>
          <p className="max-w-sm text-white/55">
            Real cars and homes from our customers in Northern Colorado. Tap any
            photo to see it full size.
          </p>
        </div>
        <ResultsGallery />
      </div>
    </section>
  );
}

/* ---------- reviews ---------- */

function ReviewCard({ name, text }: { name: string; text: string }) {
  return (
    <figure className="w-[20rem] shrink-0 rounded-3xl border border-gd-ink/10 bg-white p-7 shadow-[0_20px_50px_-30px_rgba(5,8,26,0.35)] md:w-[22rem]">
      <Stars className="h-3.5 w-3.5" />
      <blockquote className="mt-4 line-clamp-5 text-[0.95rem] leading-relaxed text-gd-ink/75">
        &ldquo;{text}&rdquo;
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3 text-sm">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gd-blue font-semibold text-white">
          {name[0]}
        </span>
        <span className="font-semibold text-gd-ink">{name}</span>
        <GoogleLogo className="ml-auto h-4 w-4" />
      </figcaption>
    </figure>
  );
}

export function ReviewsSection() {
  const half = Math.ceil(googleReviews.length / 2);
  const rows = [googleReviews.slice(0, half), googleReviews.slice(half)];
  return (
    <section id="reviews" className="scroll-mt-24 overflow-hidden bg-gd-paper py-24 text-gd-ink md:py-32">
      <div className="mx-auto mb-14 flex max-w-7xl flex-wrap items-end justify-between gap-8 px-5 md:px-8">
        <div>
          <Kicker>Reviews</Kicker>
          <h2 className="mt-5 font-heading text-5xl font-semibold tracking-[-0.04em] md:text-7xl">
            Neighbors <Serif className="text-gd-blue">talk.</Serif>
          </h2>
        </div>
        <div className="flex items-center gap-5">
          <span className="font-heading text-7xl font-semibold tracking-tighter">5.0</span>
          <div>
            <Stars />
            <p className="mt-1 text-sm text-gd-ink/60">160+ reviews on Google</p>
          </div>
        </div>
      </div>
      <div className="space-y-5 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        {rows.map((row, r) => (
          <div key={r} className="flex overflow-hidden">
            <div
              className={`${r === 0 ? "marquee-left" : "marquee-right"} flex shrink-0 gap-5 pr-5 hover:[animation-play-state:paused]`}
              style={{ animationDuration: "70s" }}
            >
              {[...row, ...row].map((rv, i) => (
                <ReviewCard key={`${rv.name}-${i}`} name={rv.name} text={rv.text} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

const FAQ_QUESTIONS = [
  "How long does a full car detailing take?",
  "Do I need to provide cleaning supplies?",
  "Are your cleaners trained and insured?",
  "How often should I schedule property cleaning?",
  "Can car detailing remove odors and pet hair?",
  "Do I need an appointment for car detailing?",
];

type FaqBlock = { type: string; items?: { q: string; a: string }[] };

export function FaqSection() {
  const all = (sitePages.faqs.blocks as FaqBlock[]).find((b) => b.type === "faq")?.items ?? [];
  const items = FAQ_QUESTIONS.map((q) => all.find((i) => i.q === q)).filter(
    (i): i is { q: string; a: string } => Boolean(i),
  );
  return (
    <section id="faq" className="scroll-mt-24 bg-white py-24 text-gd-ink md:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <Kicker>FAQ</Kicker>
          <h2 className="mt-5 font-heading text-5xl font-semibold tracking-[-0.04em] md:text-6xl">
            Good <Serif className="text-gd-blue">questions.</Serif>
          </h2>
          <p className="mt-6 max-w-sm text-gd-ink/60">
            Anything else? Call or text{" "}
            <a href={siteInfo.phoneHref} className="whitespace-nowrap font-semibold text-gd-ink underline decoration-gd-yellow decoration-2 underline-offset-4">
              {siteInfo.phone}
            </a>
            .
          </p>
        </div>
        <div className="border-t border-gd-ink/15">
          {items.map((i) => (
            <details key={i.q} className="group border-b border-gd-ink/15">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-heading text-lg font-medium md:text-xl">
                {i.q}
                <span className="relative h-9 w-9 shrink-0 rounded-full border border-gd-ink/15 transition group-open:rotate-45 group-open:border-gd-blue group-open:bg-gd-blue group-open:text-white">
                  <span className="absolute inset-0 grid place-items-center text-xl leading-none">+</span>
                </span>
              </summary>
              <p className="-mt-1 max-w-2xl pb-7 leading-relaxed text-gd-ink/60">{i.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- final CTA + footer ---------- */

export function FinalCta() {
  return (
    <section className="gd-grain relative isolate overflow-hidden bg-gd-blue py-28 text-white md:py-40">
      <div aria-hidden className="absolute -right-32 -top-32 -z-10 h-[30rem] w-[30rem] rounded-full bg-gd-sky/50 blur-[120px]" />
      <div aria-hidden className="absolute -bottom-40 -left-20 -z-10 h-[26rem] w-[26rem] rounded-full bg-gd-ink/60 blur-[120px]" />
      <div className="mx-auto max-w-7xl px-5 text-center md:px-8">
        <h2 className="mx-auto max-w-4xl font-heading text-[clamp(3rem,8vw,7rem)] font-semibold leading-[0.92] tracking-[-0.045em]">
          Ready when <Serif className="text-gd-yellow">you are.</Serif>
        </h2>
        <p className="mx-auto mt-7 max-w-md text-lg text-white/75">
          Choose a service, pick a time, and let us handle the details.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
          <BookButton className={ctaPrimary}>
            Choose a service
            <Arrow />
          </BookButton>
          <a href={siteInfo.phoneHref} className="text-sm font-medium text-white/80 underline-offset-4 hover:underline">
            or call <span className="whitespace-nowrap">{siteInfo.phone}</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="relative overflow-hidden bg-gd-ink text-white/55">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-10 pt-20 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Image src="/images/logo.avif" alt="Go Details" width={160} height={64} className="h-14 w-auto" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">
            Premium mobile detailing and cleaning for {siteInfo.cities.join(", ")}.
          </p>
        </div>
        <div className="text-sm">
          <p className="text-xs uppercase tracking-[0.25em] text-white/35">Contact</p>
          <ul className="mt-4 space-y-2">
            <li><a href={siteInfo.phoneHref} className="hover:text-white">{siteInfo.phone}</a></li>
            <li><a href={`mailto:${siteInfo.email}`} className="hover:text-white">{siteInfo.email}</a></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="text-xs uppercase tracking-[0.25em] text-white/35">Visit</p>
          <p className="mt-4 leading-relaxed">{siteInfo.address}</p>
        </div>
        <div className="text-sm">
          <p className="text-xs uppercase tracking-[0.25em] text-white/35">Follow</p>
          <ul className="mt-4 space-y-2">
            <li><a href={siteInfo.instagram} className="hover:text-white">Instagram</a></li>
            <li><a href={siteInfo.facebook} className="hover:text-white">Facebook</a></li>
          </ul>
        </div>
      </div>

      <p
        aria-hidden
        className="gd-outline-text select-none whitespace-nowrap text-center font-heading text-[17vw] font-semibold leading-[0.85] tracking-[-0.06em]"
      >
        Go Details
      </p>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-5 py-6 text-xs md:px-8">
          <p>© {new Date().getFullYear()} Go Details. All rights reserved.</p>
          <p className="flex gap-6">
            <Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms-of-service" className="hover:text-white">Terms of Service</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
