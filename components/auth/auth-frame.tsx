import type { ReactNode } from "react";
import { GlassPanel } from "@/components/glass-panel";

export type AuthFrameProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Links under the card, e.g. "Already have an account? Log in". */
  footer?: ReactNode;
};

/** Centered glass card used by the signup / login / password pages. */
export function AuthFrame({ eyebrow, title, description, children, footer }: AuthFrameProps) {
  return (
    <div className="mx-auto w-full max-w-md">
      <GlassPanel padding="lg" className="rounded-[2rem]">
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{eyebrow}</p>}
        <h1 className="mt-2 font-display text-4xl italic leading-[1.05] tracking-tight text-ink sm:text-[2.75rem]">{title}</h1>
        {description && <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">{description}</p>}
        <div className="mt-7">{children}</div>
      </GlassPanel>
      {footer && <div className="mt-6 text-center text-sm text-ink-muted">{footer}</div>}
    </div>
  );
}
