"use client";

import Image from "next/image";
import { useState } from "react";
import { useBooking } from "@/components/landing/BookingProvider";
import { SERVICES } from "@/lib/booking";

/**
 * Four services as an expanding panel rail (desktop) / stacked cards (mobile).
 * Hover or focus expands a panel; clicking opens the booking flow for it.
 */
export function ServicesShowcase() {
  const [active, setActive] = useState(0);
  const { open } = useBooking();

  return (
    <div className="flex flex-col gap-3 lg:h-[34rem] lg:flex-row">
      {SERVICES.map((s, i) => {
        const isActive = i === active;
        return (
          <button
            key={s.id}
            type="button"
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => open(s.id)}
            aria-label={`Book ${s.name}`}
            className={`group relative isolate h-[22rem] overflow-hidden rounded-[1.75rem] text-left text-white outline-none ring-gd-yellow transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] focus-visible:ring-2 lg:h-auto ${
              isActive ? "lg:flex-[3.2]" : "lg:flex-[1]"
            }`}
          >
            <div className="absolute inset-0 -z-10 flex">
              {[s.image, s.image2].filter(Boolean).map((src) => (
                <div key={src} className="relative h-full flex-1">
                  <Image
                    src={src!}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className={`object-cover transition duration-[1200ms] ${isActive ? "scale-105" : "scale-100 lg:grayscale-[35%]"}`}
                  />
                </div>
              ))}
            </div>
            <div
              className={`absolute inset-0 -z-10 transition duration-700 ${
                isActive
                  ? "bg-gradient-to-t from-gd-ink via-gd-ink/50 to-transparent"
                  : "bg-gd-ink/60 lg:bg-gd-ink/70"
              }`}
            />

            <div className="flex h-full flex-col justify-between p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="font-serif text-2xl italic text-gd-yellow">0{i + 1}</span>
                <span
                  className={`rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs backdrop-blur transition ${
                    isActive ? "opacity-100" : "lg:opacity-0"
                  }`}
                >
                  {s.fromPrice}
                </span>
              </div>

              <div>
                <h3
                  className={`font-heading font-semibold tracking-tight transition-all duration-700 ${
                    isActive ? "text-3xl md:text-4xl" : "text-2xl lg:text-xl"
                  }`}
                >
                  {s.name}
                </h3>
                <div
                  className={`grid transition-all duration-700 ${
                    isActive ? "grid-rows-[1fr] opacity-100" : "grid-rows-[1fr] opacity-100 lg:grid-rows-[0fr] lg:opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="mt-3 max-w-md text-white/75">{s.description}</p>
                    <span className="mt-6 inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-sm font-semibold text-gd-ink transition group-hover:bg-gd-yellow">
                      Book {s.id === "bundle" ? "the bundle" : s.name.toLowerCase()}
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-gd-ink text-white">
                        →
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
