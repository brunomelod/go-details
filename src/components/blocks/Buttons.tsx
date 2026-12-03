import Link from "next/link";
import type { Cta } from "@/content/types";

function isInternal(href: string) {
  return href.startsWith("/");
}

/** Normalizes the all-caps / mixed-case labels copied from the old site. */
function label(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function CtaButton({
  cta,
  onDark = false,
}: {
  cta: Cta;
  onDark?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold uppercase tracking-wide transition";
  const primary = "bg-accent text-accent-fg hover:opacity-90";
  const secondary = onDark
    ? "border border-white/40 text-white hover:bg-white/10"
    : "border border-border text-foreground hover:border-accent hover:text-accent";
  const className = `${base} ${cta.style === "primary" ? primary : secondary}`;

  return isInternal(cta.href) ? (
    <Link href={cta.href} className={className}>
      {label(cta.label)}
    </Link>
  ) : (
    <a href={cta.href} className={className}>
      {label(cta.label)}
    </a>
  );
}

export function CtaRow({
  ctas,
  onDark = false,
  className = "",
}: {
  ctas: Cta[];
  onDark?: boolean;
  className?: string;
}) {
  if (!ctas.length) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {ctas.map((cta) => (
        <CtaButton key={cta.label + cta.href} cta={cta} onDark={onDark} />
      ))}
    </div>
  );
}
