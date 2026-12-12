"use client";

import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/cn";

export type Choice<V extends string> = { value: V; label: ReactNode; description?: ReactNode; icon?: ReactNode };

/**
 * Radio group drawn as selectable glass cards. Native radios underneath, so arrow keys, form submission
 * and screen readers behave normally.
 */
export function ChoiceCards<V extends string>({
  legend,
  name,
  value,
  onChange,
  choices,
  columns = 2,
  hint,
  error,
  compact,
  invalidRef,
}: {
  legend: ReactNode;
  name: string;
  value: V | "";
  onChange: (value: V) => void;
  choices: readonly Choice<V>[];
  columns?: 1 | 2 | 3 | 4;
  hint?: ReactNode;
  error?: ReactNode;
  /** Smaller cards for long lists such as topics. */
  compact?: boolean;
  invalidRef?: boolean;
}) {
  return (
    <fieldset className="min-w-0" aria-invalid={error || invalidRef ? true : undefined}>
      <legend className="mb-2 text-sm font-semibold text-ink">{legend}</legend>
      {hint && <p className="-mt-1 mb-3 text-[0.8125rem] leading-relaxed text-ink-muted">{hint}</p>}
      <div className={cn("grid gap-2.5", columns === 1 && "grid-cols-1", columns === 2 && "grid-cols-1 sm:grid-cols-2", columns === 3 && "grid-cols-2 sm:grid-cols-3", columns === 4 && "grid-cols-2 sm:grid-cols-4")}>
        {choices.map((choice) => {
          const selected = choice.value === value;
          return (
            <label
              key={choice.value}
              className={cn(
                "group relative flex cursor-pointer gap-3 rounded-pebble transition duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                compact ? "items-center p-3" : "items-start p-4",
                selected ? "bg-white/10 shadow-[inset_0_0_0_1.5px_var(--accent)]" : "bg-white/[0.04] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] hover:bg-white/[0.07]",
              )}
            >
              <input
                type="radio"
                name={name}
                value={choice.value}
                checked={selected}
                onChange={() => onChange(choice.value)}
                className="sr-only"
              />
              {choice.icon && (
                <span className={cn("flex shrink-0 items-center justify-center rounded-full [&_svg]:size-[1.125rem]", compact ? "size-8" : "size-10", selected ? "pebble-accent" : "glass-pebble text-accent")} aria-hidden>
                  {choice.icon}
                </span>
              )}
              <span className="min-w-0">
                <span className={cn("block font-semibold leading-snug text-ink", compact ? "text-sm" : "text-[0.9375rem]")}>{choice.label}</span>
                {choice.description && <span className="mt-0.5 block text-[0.8125rem] leading-relaxed text-ink-muted">{choice.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-coral">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  );
}
