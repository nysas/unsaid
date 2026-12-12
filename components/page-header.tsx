import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Heading block for pages rendered inside <AppShell>. Matches the shell's own title styling. */
export function PageHeader({
  title,
  description,
  actions,
  back,
  eyebrow,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Controls placed to the right of the title. */
  actions?: ReactNode;
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {back && (
        <Link
          href={back.href}
          className="mb-4 inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">{eyebrow}</p>}
          <h1 className="font-display text-4xl italic leading-tight tracking-tight text-ink sm:text-5xl">{title}</h1>
          {description && <p className="mt-2 max-w-xl text-[0.9375rem] leading-relaxed text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
