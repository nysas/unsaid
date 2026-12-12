import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/components/cn";

export type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
  label: ReactNode;
  description?: ReactNode;
};

/** Native checkbox with a pebble-style box. Keyboard, form and validation behaviour stay native. */
export function Checkbox({ label, description, className, id, ...props }: CheckboxProps) {
  return (
    <label htmlFor={id} className={cn("group flex cursor-pointer items-start gap-3 text-sm", className)}>
      <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          className="peer absolute inset-0 size-5 cursor-pointer appearance-none rounded-md bg-white/8 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22),inset_0_1px_3px_rgb(0_0_0/0.3)] transition checked:bg-accent checked:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_0_12px_-2px_rgb(var(--accent-rgb)/0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          {...props}
        />
        <Check aria-hidden strokeWidth={3} className="pointer-events-none relative size-3.5 text-accent-ink opacity-0 transition peer-checked:opacity-100" />
      </span>
      <span className="min-w-0">
        <span className="text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[0.8125rem] text-ink-muted">{description}</span>}
      </span>
    </label>
  );
}
