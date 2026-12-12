import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "@/components/cn";

const variants = {
  default: "glass",
  strong: "glass-strong",
  subtle: "glass-subtle",
} as const;

const paddings = {
  none: "",
  sm: "p-3 sm:p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
} as const;

const radii = {
  md: "rounded-pebble",
  lg: "rounded-glass",
  full: "rounded-full",
} as const;

export type GlassPanelProps<T extends ElementType = "div"> = {
  as?: T;
  variant?: keyof typeof variants;
  padding?: keyof typeof paddings;
  radius?: keyof typeof radii;
  /** Adds a gentle hover lift for clickable panels. */
  interactive?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/** Frosted "liquid glass" surface. The building block for cards, popovers and navigation. */
export function GlassPanel<T extends ElementType = "div">({
  as,
  variant = "default",
  padding = "md",
  radius = "lg",
  interactive,
  className,
  ...props
}: GlassPanelProps<T>) {
  const Component: ElementType = as ?? "div";
  return (
    <Component
      className={cn(
        variants[variant],
        paddings[padding],
        radii[radius],
        interactive &&
          "transition duration-300 ease-(--ease-soft) hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.3),0_30px_70px_-30px_rgb(0_0_0/0.9)]",
        className,
      )}
      {...props}
    />
  );
}

export type CardProps = Omit<GlassPanelProps<"article">, "title"> & {
  title?: ReactNode;
  description?: ReactNode;
  /** Icon or avatar shown before the title. */
  icon?: ReactNode;
  /** Controls aligned to the right of the header (buttons, badges, menus). */
  actions?: ReactNode;
  footer?: ReactNode;
  /** Heading level for the title. Defaults to h3. */
  headingLevel?: 2 | 3 | 4;
};

/** A GlassPanel with an optional header (icon, title, description, actions) and footer. */
export function Card({ title, description, icon, actions, footer, headingLevel = 3, children, className, ...props }: CardProps) {
  const Heading = `h${headingLevel}` as const;
  const hasHeader = title || description || icon || actions;
  return (
    <GlassPanel as="article" className={cn("flex flex-col gap-4", className)} {...props}>
      {hasHeader && (
        <header className="flex items-start gap-3">
          {icon && <div className="shrink-0">{icon}</div>}
          <div className="min-w-0 flex-1">
            {title && <Heading className="text-base font-semibold tracking-tight text-ink">{title}</Heading>}
            {description && <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
      {footer && <footer className="mt-auto flex flex-wrap items-center gap-2 border-t border-white/8 pt-4">{footer}</footer>}
    </GlassPanel>
  );
}
