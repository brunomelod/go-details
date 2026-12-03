"use client";

import Link from "next/link";
import { useState } from "react";
import type { AutoPricingBlock } from "@/content/types";

export function AutoPricingTabs({ block }: { block: AutoPricingBlock }) {
  const [active, setActive] = useState(0);
  const tab = block.tabs[active];
  if (!tab) return null;

  return (
    <section className="bg-elevated py-16">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {block.tag && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {block.tag}
          </p>
        )}
        <h2 className="mt-2 font-heading text-3xl font-semibold md:text-4xl">
          {block.title}
        </h2>
        {block.text && <p className="mt-3 max-w-2xl text-muted">{block.text}</p>}

        <div
          role="tablist"
          aria-label="Detailing packages"
          className="mt-8 flex flex-wrap gap-2"
        >
          {block.tabs.map((t, i) => (
            <button
              key={t.name}
              role="tab"
              type="button"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                i === active
                  ? "bg-accent text-accent-fg"
                  : "border border-border text-muted hover:text-foreground"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          aria-label={tab.name}
          className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {tab.cards.map((card) => (
            <article
              key={card.vehicle}
              className="flex flex-col rounded-2xl border border-border bg-card p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold">{card.vehicle}</h3>
                {card.icon && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={card.icon}
                    alt=""
                    className="icon-adapt h-10 w-auto opacity-80"
                  />
                )}
              </div>
              {card.price != null && (
                <p className="mt-4 text-4xl font-semibold text-accent">
                  <span className="align-top text-xl">$</span>
                  {card.price}
                </p>
              )}
              <ul className="mt-4 flex-1 space-y-2 text-sm text-muted">
                {card.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span aria-hidden className="text-accent">
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/quiz-auto-detailing"
                className="mt-6 rounded-full border border-border px-5 py-2.5 text-center text-sm font-semibold uppercase hover:border-accent hover:text-accent"
              >
                Get started
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
