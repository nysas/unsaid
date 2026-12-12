"use client";

import { useState, type ChangeEvent, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/components/cn";
import { controlSurface, FieldShell, useFieldIds } from "@/components/field";

export type TextareaProps = ComponentProps<"textarea"> & {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** Shows "used / max" when maxLength is set. Defaults to true. */
  showCount?: boolean;
  /** Grows with content (CSS field-sizing where supported). Defaults to true. */
  autoResize?: boolean;
  containerClassName?: string;
};

/** Labelled multi-line input with a live character count and a polite warning near the limit. */
export function Textarea({
  id,
  label,
  hideLabel,
  hint,
  error,
  showCount = true,
  autoResize = true,
  maxLength,
  required,
  value,
  defaultValue,
  onChange,
  rows = 5,
  className,
  containerClassName,
  ...props
}: TextareaProps) {
  const ids = useFieldIds(id, { hint, error });
  const [uncontrolledLength, setUncontrolledLength] = useState(String(defaultValue ?? "").length);
  const length = value !== undefined ? String(value).length : uncontrolledLength;
  const remaining = maxLength ? maxLength - length : null;
  const nearLimit = remaining !== null && maxLength ? remaining <= Math.max(20, Math.round(maxLength * 0.1)) : false;
  const counterId = `${ids.controlId}-count`;

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    if (value === undefined) setUncontrolledLength(event.target.value.length);
    onChange?.(event);
  }

  const counter =
    maxLength && showCount ? (
      <span id={counterId} className={cn("tabular-nums", nearLimit ? "text-honey" : "text-ink-subtle")}>
        {length.toLocaleString()} / {maxLength.toLocaleString()}
      </span>
    ) : null;

  return (
    <FieldShell {...ids} label={label} hideLabel={hideLabel} hint={hint} error={error} required={required} labelAside={counter} className={containerClassName}>
      <textarea
        id={ids.controlId}
        rows={rows}
        maxLength={maxLength}
        required={required}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={[ids.describedBy, counter ? counterId : null].filter(Boolean).join(" ") || undefined}
        className={cn(
          controlSurface,
          "min-h-28 resize-y px-4 py-3 text-[0.9375rem] leading-relaxed",
          autoResize && "field-sizing-content max-h-[60vh]",
          className,
        )}
        {...props}
      />
      <span className="sr-only" aria-live="polite">
        {nearLimit && remaining !== null ? `${remaining} characters left` : ""}
      </span>
    </FieldShell>
  );
}
