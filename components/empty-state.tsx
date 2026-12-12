import type { ReactNode } from "react";
import { cn } from "@/components/cn";

export type EmptyStateProps = {
  /** A lucide icon element, e.g. <Inbox />. */
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Usually a Button or ButtonLink. */
  action?: ReactNode;
  className?: string;
};

/** Friendly placeholder for empty lists ("No replies yet"). Renders a glowing glass orb around the icon. */
export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      {icon && (
        <div className="relative mb-5">
          <div aria-hidden className="absolute inset-0 -z-10 scale-150 rounded-full bg-accent/25 blur-2xl" />
          <div className="glass-pebble flex size-16 items-center justify-center rounded-full text-accent [&_svg]:size-7" aria-hidden>
            {icon}
          </div>
        </div>
      )}
      <h3 className="font-display text-2xl italic text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
