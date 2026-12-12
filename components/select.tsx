"use client";

import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import { useId, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/components/cn";
import { controlSurface, FieldShell, useFieldIds } from "@/components/field";

export type SelectOption = { value: string; label: string; disabled?: boolean };

export type SelectProps = Omit<ComponentProps<"select">, "children"> & {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  options: readonly SelectOption[];
  /** Adds a disabled first option, e.g. "Choose a domain". */
  placeholder?: string;
  containerClassName?: string;
};

/** Native <select> with glass styling — fully accessible on every platform. */
export function Select({ id, label, hideLabel, hint, error, options, placeholder, required, className, containerClassName, ...props }: SelectProps) {
  const ids = useFieldIds(id, { hint, error });
  return (
    <FieldShell {...ids} label={label} hideLabel={hideLabel} hint={hint} error={error} required={required} className={containerClassName}>
      <div className="relative">
        <select
          id={ids.controlId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          className={cn(controlSurface, "h-12 cursor-pointer appearance-none pl-4 pr-11 text-[0.9375rem] [&>option]:bg-night", className)}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
      </div>
    </FieldShell>
  );
}

export type SegmentedOption<V extends string> = { value: V; label: ReactNode; icon?: ReactNode; disabled?: boolean };

export type SegmentedControlProps<V extends string> = {
  options: readonly SegmentedOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /** Accessible name for the group (required if there is no visible label). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** When set, a hidden input carries the value in form submissions. */
  name?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
};

/** Single-choice pill switcher (radiogroup semantics, arrow-key navigation, animated thumb). */
export function SegmentedControl<V extends string>({
  options,
  value,
  onChange,
  name,
  size = "md",
  fullWidth,
  className,
  ...aria
}: SegmentedControlProps<V>) {
  const layoutId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function move(event: KeyboardEvent, index: number) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next: number | null = null;
    if (event.key in keys) next = index;
    if (event.key === "Home") next = -1;
    if (event.key === "End") next = options.length;
    if (next === null) return;
    event.preventDefault();
    const step = event.key === "Home" ? 1 : event.key === "End" ? -1 : keys[event.key];
    for (let i = 0; i < options.length; i++) {
      next = (next + step + options.length) % options.length;
      if (!options[next].disabled) break;
    }
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      {...aria}
      className={cn("glass-subtle inline-flex gap-1 rounded-full p-1", fullWidth ? "flex w-full" : "w-fit max-w-full", className)}
    >
      {name && <input type="hidden" name={name} value={value} />}
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={option.disabled}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              "relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors duration-200 disabled:opacity-40 [&_svg]:size-4",
              size === "sm" ? "h-8 px-3 text-[0.8125rem]" : "h-10 px-4 text-sm",
              fullWidth && "flex-1",
              selected ? "text-accent-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                aria-hidden
                className="pebble-accent absolute inset-0 rounded-full"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
