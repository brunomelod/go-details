import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { mainNav, siteInfo } from "@/data/site-info";
import { siteImages } from "@/data/site-images";

export function Header() {
  return (
    <header className="relative z-30 border-b border-border bg-[var(--header-bg)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
        <Link href="/" className="shrink-0">
          <Image
            src={siteImages.logo}
            alt="Go Details"
            width={140}
            height={48}
            className="h-10 w-auto object-contain md:h-12"
            priority
          />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 text-sm lg:flex">
          {mainNav.map((group) =>
            group.children ? (
              <div key={group.label} className="group relative">
                <Link
                  href={group.href}
                  className="flex items-center gap-1 rounded-full px-3 py-2 text-muted transition hover:text-foreground"
                >
                  {group.label}
                  <span aria-hidden className="text-xs">
                    ▾
                  </span>
                </Link>
                <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="min-w-64 rounded-xl border border-border bg-elevated p-2 shadow-xl">
                    {group.children.map((child) => (
                      <li key={child.href + child.label}>
                        <Link
                          href={child.href}
                          className="block rounded-lg px-3 py-2 text-muted hover:bg-card hover:text-foreground"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link
                key={group.label}
                href={group.href}
                className="rounded-full px-3 py-2 text-muted transition hover:text-foreground"
              >
                {group.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">
            <ThemeToggle />
          </span>
          <span className="sm:hidden">
            <ThemeToggle compact />
          </span>
          <a
            href={siteInfo.phoneHref}
            className="hidden rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground xl:inline-block"
          >
            {siteInfo.phone}
          </a>
          <Link
            href="/quiz-intro"
            className="rounded-full bg-accent px-4 py-2 text-xs font-semibold uppercase text-accent-fg hover:opacity-90"
          >
            Book now
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
