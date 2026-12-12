import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/cn";

export type CalloutTone = "info" | "success" | "warning" | "danger" | "accent";

const tones: Record<CalloutTone, { box: string; icon: ReactNode }> = {
  info: { box: "bg-[rgb(169_220_255/0.09)] shadow-[inset_0_0_0_1px_rgb(169_220_255/0.24)] [--tone:var(--color-sky)]", icon: <Info aria-hidden /> },
  success: { box: "bg-[rgb(174_240_214/0.09)] shadow-[inset_0_0_0_1px_rgb(174_240_214/0.24)] [--tone:var(--color-mint)]", icon: <CircleCheck aria-hidden /> },
  warning: { box: "bg-[rgb(255_217_143/0.09)] shadow-[inset_0_0_0_1px_rgb(255_217_143/0.26)] [--tone:var(--color-honey)]", icon: <TriangleAlert aria-hidden /> },
  danger: { box: "bg-[rgb(255_169_163/0.1)] shadow-[inset_0_0_0_1px_rgb(255_169_163/0.28)] [--tone:var(--color-coral)]", icon: <CircleAlert aria-hidden /> },
  accent: { box: "bg-[rgb(var(--accent-rgb)/0.1)] shadow-[inset_0_0_0_1px_rgb(var(--accent-rgb)/0.26)] [--tone:var(--accent)]", icon: <Info aria-hidden /> },
};

export type CalloutProps = {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  /** Overrides the tone's default icon. Pass null for none. */
  icon?: ReactNode;
  /** "alert" interrupts screen readers (errors); "status" announces politely. */
  role?: "alert" | "status";
  action?: ReactNode;
  className?: string;
};

/** Tinted inline message: form errors, notices, privacy and safety prompts. */
export function Callout({ tone = "info", title, children, icon, role, action, className }: CalloutProps) {
  const config = tones[tone];
  const shownIcon = icon === undefined ? config.icon : icon;
  return (
    <div role={role} className={cn("flex gap-3 rounded-pebble p-4 text-sm leading-relaxed backdrop-blur-md", config.box, className)}>
      {shownIcon && <span className="mt-0.5 shrink-0 text-(--tone) [&_svg]:size-[1.125rem]">{shownIcon}</span>}
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-(--tone)">{title}</p>}
        {children && <div className={cn("text-ink-muted", title && "mt-1")}>{children}</div>}
        {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}
