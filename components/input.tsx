"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/components/cn";
import { controlSurface, FieldShell, useFieldIds } from "@/components/field";

export type InputProps = Omit<ComponentProps<"input">, "size"> & {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  labelAside?: ReactNode;
  /** Icon shown inside the field on the left. */
  leading?: ReactNode;
  /** Content inside the field on the right (icon, button, unit). */
  trailing?: ReactNode;
  containerClassName?: string;
};

/** Labelled text input with hint, inline error and optional leading/trailing adornments. */
export function Input({
  id,
  label,
  hideLabel,
  hint,
  error,
  labelAside,
  leading,
  trailing,
  required,
  className,
  containerClassName,
  ...props
}: InputProps) {
  const ids = useFieldIds(id, { hint, error });
  return (
    <FieldShell {...ids} label={label} hideLabel={hideLabel} hint={hint} error={error} required={required} labelAside={labelAside} className={containerClassName}>
      <div className="relative">
        {leading && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-subtle [&_svg]:size-[1.125rem]">
            {leading}
          </span>
        )}
        <input
          id={ids.controlId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          className={cn(controlSurface, "h-12 px-4 text-[0.9375rem]", leading && "pl-11", trailing && "pr-12", className)}
          {...props}
        />
        {trailing && <span className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</span>}
      </div>
    </FieldShell>
  );
}

export type PasswordInputProps = Omit<InputProps, "type" | "trailing">;

/** Password field with an accessible show/hide toggle. */
export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="flex size-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-white/10 hover:text-ink"
        >
          {visible ? <EyeOff aria-hidden className="size-[1.125rem]" /> : <Eye aria-hidden className="size-[1.125rem]" />}
        </button>
      }
    />
  );
}
