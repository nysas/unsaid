import Link from "next/link";
import { cn } from "@/components/cn";
import { Logo } from "@/components/logo";
import { CrisisSupport } from "@/components/safety";

/** Public footer: brand, key links, crisis lines and the "not professional advice" note. */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("px-4 pb-10 pt-16 sm:px-6", className)}>
      <div className="glass mx-auto flex max-w-6xl flex-col gap-8 rounded-glass p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">Some things are easier to say when nobody knows who you are.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
              <li><Link className="text-ink-muted transition hover:text-ink" href="/#how-it-works">How it works</Link></li>
              <li><Link className="text-ink-muted transition hover:text-ink" href="/guidelines">Guidelines</Link></li>
              <li><Link className="text-ink-muted transition hover:text-ink" href="/#safety">Safety &amp; privacy</Link></li>
              <li><Link className="text-ink-muted transition hover:text-ink" href="/login">Log in</Link></li>
              <li><Link className="text-ink-muted transition hover:text-ink" href="/#domains">Topics</Link></li>
              <li><Link className="text-ink-muted transition hover:text-ink" href="/signup">Join</Link></li>
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-3 border-t border-white/8 pt-6">
          <CrisisSupport variant="compact" />
          <p className="text-xs leading-relaxed text-ink-subtle">
            Unsaid offers peer perspectives, not professional, medical, legal or financial advice. © {new Date().getFullYear()} Unsaid.
          </p>
        </div>
      </div>
    </footer>
  );
}
