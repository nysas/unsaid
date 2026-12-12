"use client";

import { Check } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/components/cn";

export type ToggleProps = {
  label: ReactNode;
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Submits "on" under this name when checked (like a checkbox). */
  name?: string;
  disabled?: boolean;
  className?: string;
};

/** iOS-style switch (role="switch") with a soft glass knob. Works controlled or uncontrolled. */
export function Toggle({ label, description, checked, defaultChecked = false, onCheckedChange, name, disabled, className }: ToggleProps) {
  const [internal, setInternal] = useState(defaultChecked);
  const on = checked ?? internal;
  const labelId = useId();
  const descriptionId = useId();

  function toggle() {
    if (checked === undefined) setInternal(!on);
    onCheckedChange?.(!on);
  }

  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <span id={labelId} className="block text-sm font-semibold text-ink" onClick={disabled ? undefined : toggle}>
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="mt-0.5 block text-[0.8125rem] leading-relaxed text-ink-muted">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          "relative h-8 w-[3.25rem] shrink-0 rounded-full transition-[background-color,box-shadow] duration-300 disabled:opacity-50",
          on
            ? "bg-accent shadow-[inset_0_1px_3px_rgb(0_0_0/0.25),0_0_18px_-4px_rgb(var(--accent-rgb)/0.6)]"
            : "bg-white/12 shadow-[inset_0_1px_3px_rgb(0_0_0/0.4),inset_0_0_0_1px_rgb(255_255_255/0.1)]",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute left-1 top-1 flex size-6 items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_25%,#fff,#e8e4f6)] text-accent-ink",
            "shadow-[0_3px_8px_rgb(0_0_0/0.35),inset_0_-1px_2px_rgb(0_0_0/0.12)] transition-transform duration-300 ease-(--ease-spring)",
            on && "translate-x-5",
          )}
        >
          {on && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </button>
      {name && on && <input type="hidden" name={name} value="on" />}
    </div>
  );
}
