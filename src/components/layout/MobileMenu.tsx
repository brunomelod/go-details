"use client";

import Link from "next/link";
import { useState } from "react";
import { mainNav, siteInfo } from "@/data/site-info";

export function MobileMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-lg"
      >
        {open ? "✕" : "☰"}
      </button>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          // Close the menu when any link inside it is followed.
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
          className="absolute inset-x-0 top-full max-h-[80vh] overflow-y-auto border-b border-border bg-elevated px-4 py-4 shadow-xl"
        >
          <ul className="space-y-1">
            {mainNav.map((group) => (
              <li key={group.label}>
                <Link href={group.href} className="block rounded-lg px-3 py-2 font-medium">
                  {group.label}
                </Link>
                {group.children && (
                  <ul className="mb-2 ml-3 border-l border-border pl-3">
                    {group.children.slice(1).map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          className="block rounded-lg px-3 py-1.5 text-sm text-muted"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <a
            href={siteInfo.phoneHref}
            className="mt-3 block rounded-full border border-border px-4 py-2.5 text-center text-sm font-medium"
          >
            Call {siteInfo.phone}
          </a>
        </nav>
      )}
    </div>
  );
}
