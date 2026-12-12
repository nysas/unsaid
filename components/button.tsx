import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/components/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-tight " +
  "transition-[transform,filter,background-color,box-shadow,opacity] duration-200 ease-(--ease-soft) " +
  "active:translate-y-px active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 " +
  "focus-visible:outline-offset-[3px] [&_svg]:size-[1.1em] [&_svg]:shrink-0";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "pebble-accent hover:brightness-[1.06] active:brightness-95",
  secondary: "glass-pebble text-ink hover:bg-white/12",
  ghost: "text-ink-muted hover:bg-white/8 hover:text-ink active:bg-white/12",
  danger:
    "bg-[rgb(255_169_163/0.14)] text-coral shadow-[inset_0_1px_0_0_rgb(255_255_255/0.18),inset_0_0_0_1px_rgb(255_169_163/0.32),0_8px_20px_-10px_rgb(0_0_0/0.8)] hover:bg-[rgb(255_169_163/0.22)]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-[0.9375rem]",
  lg: "h-13 px-7 text-base",
};

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: "size-9",
  md: "size-11",
  lg: "size-13",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  fullWidth,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  return cn(base, variantClasses[variant], sizeClasses[size], fullWidth && "w-full", className);
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Icon rendered before the label. Replaced by a spinner while loading. */
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
};

export type ButtonProps = ComponentProps<"button"> &
  CommonProps & {
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean;
    /** Optional label announced/shown while loading, e.g. "Signing in…". */
    loadingText?: ReactNode;
  };

export function Button({
  variant,
  size,
  fullWidth,
  leadingIcon,
  trailingIcon,
  loading,
  loadingText,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading ? <LoaderCircle aria-hidden className="animate-spin" /> : leadingIcon}
      {loading && loadingText ? loadingText : children}
      {!loading && trailingIcon}
    </button>
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> & CommonProps;

/** A Next.js Link styled as a Button. */
export function ButtonLink({ variant, size, fullWidth, leadingIcon, trailingIcon, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ variant, size, fullWidth, className })} {...props}>
      {leadingIcon}
      {children}
      {trailingIcon}
    </Link>
  );
}

export type IconButtonProps = Omit<ComponentProps<"button">, "children"> & {
  /** Accessible name; required because the button only shows an icon. */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** Circular icon-only button with a required accessible label. */
export function IconButton({ label, icon, variant = "ghost", size = "md", className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(base, variantClasses[variant], iconSizeClasses[size], "px-0", className)}
      {...props}
    >
      {icon}
    </button>
  );
}
