import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/cn";

export type ChipProps = {
  children: ReactNode;
  icon?: ReactNode;
  /** When provided with onSelectedChange, the chip becomes a toggle button (aria-pressed). */
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  /** Adds a remove button labelled "Remove {label}". */
  onRemove?: () => void;
  /** Text used in the remove button's accessible label. Defaults to children when it is a string. */
  removeLabel?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
};

const sizes = { sm: "h-7 px-2.5 text-xs gap-1 [&_svg]:size-3.5", md: "h-9 px-3.5 text-sm gap-1.5 [&_svg]:size-4" } as const;

/**
 * Pill-shaped chip. Static by default (a Tag); toggleable when `onSelectedChange` is set;
 * removable when `onRemove` is set.
 */
export function Chip({ children, icon, selected, onSelectedChange, onRemove, removeLabel, disabled, size = "md", className }: ChipProps) {
  const surface = cn(
    "inline-flex select-none items-center rounded-full font-medium transition-[background-color,box-shadow,color,transform] duration-200",
    sizes[size],
    selected ? "pebble-accent" : "glass-pebble text-ink",
    className,
  );

  if (onSelectedChange) {
    return (
      <button
        type="button"
        aria-pressed={!!selected}
        disabled={disabled}
        onClick={() => onSelectedChange(!selected)}
        className={cn(surface, "cursor-pointer active:scale-[0.96] disabled:opacity-50", !selected && "hover:bg-white/14")}
      >
        {selected ? <Check aria-hidden /> : icon}
        {children}
      </button>
    );
  }

  const label = removeLabel ?? (typeof children === "string" ? children : "item");
  return (
    <span className={cn(surface, onRemove && "pr-1")}>
      {icon}
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${label}`}
          className="ml-0.5 flex size-6 items-center justify-center rounded-full opacity-70 transition hover:bg-white/15 hover:opacity-100"
        >
          <X aria-hidden />
        </button>
      )}
    </span>
  );
}

/** Non-interactive chip alias for labels such as domains. */
export function Tag(props: Omit<ChipProps, "selected" | "onSelectedChange" | "onRemove">) {
  return <Chip {...props} />;
}
