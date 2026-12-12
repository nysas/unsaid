import { BadgeCheck } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/cn";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info" | "qualified";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-white/10 text-ink-muted shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]",
  accent: "bg-[rgb(var(--accent-rgb)/0.16)] text-accent shadow-[inset_0_0_0_1px_rgb(var(--accent-rgb)/0.3)]",
  success: "bg-[rgb(174_240_214/0.14)] text-mint shadow-[inset_0_0_0_1px_rgb(174_240_214/0.3)]",
  warning: "bg-[rgb(255_217_143/0.14)] text-honey shadow-[inset_0_0_0_1px_rgb(255_217_143/0.3)]",
  danger: "bg-[rgb(255_169_163/0.14)] text-coral shadow-[inset_0_0_0_1px_rgb(255_169_163/0.3)]",
  info: "bg-[rgb(169_220_255/0.14)] text-sky shadow-[inset_0_0_0_1px_rgb(169_220_255/0.3)]",
  qualified: "pebble-accent",
};

export type BadgeProps = {
  children: ReactNode;
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
  /** Tooltip text (also exposed to assistive tech via title). */
  title?: string;
};

/** Small status label. Use `tone="qualified"` or <QualifiedBadge /> for community-recognised repliers. */
export function Badge({ children, tone = "neutral", icon, className, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold tracking-tight [&_svg]:size-3.5",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** Marks a replier whose community feedback qualifies them as a trusted perspective. */
export function QualifiedBadge({ className, label = "Qualified" }: { className?: string; label?: string }) {
  return (
    <Badge tone="qualified" icon={<BadgeCheck aria-hidden />} title="Consistently helpful, based on community feedback" className={className}>
      {label}
    </Badge>
  );
}

/** Count bubble for notifications. Hidden when count is 0. */
export function CountBadge({ count, max = 99, className, label }: { count: number; max?: number; className?: string; label?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "pebble-accent inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-bold tabular-nums",
        className,
      )}
    >
      {count > max ? `${max}+` : count}
      {label && <span className="sr-only"> {label}</span>}
    </span>
  );
}
