"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { galleryPhotos } from "@/data/gallery";

const TILES = [
  "col-span-2 row-span-2",
  "",
  "",
  "row-span-2",
  "",
  "col-span-2 md:col-span-1",
  "",
  "md:col-span-2",
];

export function ResultsGallery() {
  const [open, setOpen] = useState<number | null>(null);
  const shown = galleryPhotos.slice(0, TILES.length);

  return (
    <>
      <div className="grid auto-rows-[11rem] grid-cols-2 gap-3 [perspective:1400px] md:auto-rows-[14rem] md:grid-cols-4 md:gap-4">
        {shown.map((p, i) => (
          <button
            key={p.src}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={`Open photo: ${p.caption}`}
            className={`group relative overflow-hidden rounded-3xl text-left outline-none ring-gd-yellow transition duration-700 [transform-style:preserve-3d] hover:[transform:rotateX(4deg)_rotateY(-4deg)_translateZ(10px)] focus-visible:ring-2 ${TILES[i]}`}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes="(min-width: 768px) 40vw, 50vw"
              className="object-cover transition duration-[1200ms] group-hover:scale-110"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-gd-ink/70 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
            <span className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white opacity-0 transition group-hover:opacity-100">
              <span className="rounded-full bg-gd-ink/60 px-3 py-1 backdrop-blur">{p.caption}</span>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-gd-ink">
                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H3v5M12 3h5v5M8 17H3v-5M12 17h5v-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={() => setOpen(0)}
          className="group inline-flex items-center gap-3 rounded-full border border-white/20 py-2 pl-6 pr-2 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
        >
          View all {galleryPhotos.length} photos
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-gd-ink transition group-hover:scale-105">
            +
          </span>
        </button>
      </div>

      {open != null ? <Lightbox start={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function Lightbox({ start, onClose }: { start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const total = galleryPhotos.length;
  const photo = galleryPhotos[index];
  const touchX = useRef<number | null>(null);
  const thumbs = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (d: number) => setIndex((i) => (i + d + total) % total),
    [total],
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  useEffect(() => {
    thumbs.current
      ?.querySelector<HTMLElement>(`[data-i="${index}"]`)
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [index]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo gallery"
      className="fixed inset-0 z-[10000] flex flex-col bg-gd-ink/95 text-white backdrop-blur-xl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between px-5 py-4 md:px-8">
        <p className="text-sm text-white/60">
          <span className="font-serif text-lg italic text-gd-yellow">{index + 1}</span>
          <span> / {total}</span>
          <span className="ml-4 hidden rounded-full border border-white/15 px-3 py-1 text-xs sm:inline">{photo.tag}</span>
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close gallery"
          className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-xl text-white/80 transition hover:rotate-90 hover:bg-white/10"
        >
          ×
        </button>
      </div>

      <div
        className="relative flex-1"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div key={photo.src} className="gd-step-in absolute inset-x-4 inset-y-0 md:inset-x-24">
          <Image src={photo.src} alt={photo.alt} fill sizes="100vw" className="object-contain" priority />
        </div>

        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous photo"
          className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-gd-ink/60 backdrop-blur transition hover:bg-white hover:text-gd-ink md:grid"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next photo"
          className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-gd-ink/60 backdrop-blur transition hover:bg-white hover:text-gd-ink md:grid"
        >
          →
        </button>
      </div>

      <p className="px-5 pt-4 text-center font-heading text-lg">{photo.caption}</p>

      <div
        ref={thumbs}
        className="flex gap-2 overflow-x-auto px-5 pb-5 pt-4 [scrollbar-width:none] md:justify-center [&::-webkit-scrollbar]:hidden"
      >
        {galleryPhotos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            data-i={i}
            onClick={() => setIndex(i)}
            aria-label={`Show ${p.caption}`}
            className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl transition md:h-16 md:w-16 ${
              i === index ? "ring-2 ring-gd-yellow" : "opacity-45 hover:opacity-100"
            }`}
          >
            <Image src={p.src} alt="" fill sizes="64px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
