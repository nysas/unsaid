"use client";

import { CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/components/cn";

/** Generates stable ids for a control and its hint/error, and the matching aria-describedby. */
export function useFieldIds(id: string | undefined, { hint, error }: { hint?: ReactNode; error?: ReactNode }) {
  const generated = useId();
  const controlId = id ?? generated;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return { controlId, hintId, errorId, describedBy };
}

export const controlSurface =
  "w-full rounded-pebble bg-white/[0.05] text-ink shadow-[inset_0_1px_0_0_rgb(255_255_255/0.08),inset_0_0_0_1px_rgb(255_255_255/0.12),inset_0_2px_6px_0_rgb(0_0_0/0.25)] " +
  "transition-[box-shadow,background-color] duration-200 placeholder:text-ink-subtle hover:bg-white/[0.07] " +
  "focus-visible:bg-white/[0.08] focus-visible:outline-none focus-visible:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.1),inset_0_0_0_1.5px_var(--accent),0_0_0_4px_rgb(var(--accent-rgb)/0.18)] " +
  "disabled:cursor-not-allowed disabled:opacity-60 " +
  "aria-invalid:shadow-[inset_0_0_0_1.5px_var(--color-coral),0_0_0_4px_rgb(255_169_163/0.14)]";

export type FieldShellProps = {
  controlId: string;
  hintId: string;
  errorId: string;
  label: ReactNode;
  /** Visually hides the label while keeping it available to assistive tech. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  /** Extra content on the label row, e.g. a "Forgot password?" link or a counter. */
  labelAside?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Label, hint and error layout shared by Input, Textarea and Select. */
export function FieldShell({ controlId, hintId, errorId, label, hideLabel, hint, error, required, labelAside, className, children }: FieldShellProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className={cn("flex items-baseline justify-between gap-3", hideLabel && !labelAside && "sr-only")}>
        <label htmlFor={controlId} className={cn("text-sm font-semibold text-ink", hideLabel && "sr-only")}>
          {label}
          {required && (
            <span aria-hidden className="ml-0.5 text-accent">
              *
            </span>
          )}
        </label>
        {labelAside && <div className="text-sm text-ink-muted">{labelAside}</div>}
      </div>
      {children}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm font-medium text-coral">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {hint && (
        <div id={hintId} className="text-[0.8125rem] leading-relaxed text-ink-muted">
          {hint}
        </div>
      )}
    </div>
  );
}
