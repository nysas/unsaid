"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "@/components/button";
import { cn } from "@/components/cn";

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Buttons rendered in the footer (right-aligned on desktop, stacked on mobile). */
  footer?: ReactNode;
  /** "center" = modal dialog, "bottom" = bottom sheet, "right" = side sheet. */
  side?: "center" | "bottom" | "right";
  size?: "sm" | "md" | "lg";
  /** Hide the close (×) button, e.g. for a required confirmation. Esc still closes unless dismissible is false. */
  hideClose?: boolean;
  /** When false, Esc and backdrop clicks do not close the dialog. */
  dismissible?: boolean;
  className?: string;
};

const widths = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl" } as const;

const sides = {
  center:
    "m-auto w-[calc(100%-2rem)] rounded-glass translate-y-3 scale-[0.98] open:translate-y-0 open:scale-100 starting:open:translate-y-3 starting:open:scale-[0.98]",
  bottom:
    "mx-auto mb-0 mt-auto w-full max-w-none rounded-t-glass rounded-b-none translate-y-8 open:translate-y-0 starting:open:translate-y-8 sm:mb-auto sm:w-[calc(100%-2rem)] sm:rounded-glass",
  right:
    "my-0 ml-auto mr-0 h-dvh max-h-none w-[min(100%,28rem)] max-w-none rounded-l-glass rounded-r-none translate-x-8 open:translate-x-0 starting:open:translate-x-8",
} as const;

/**
 * Modal dialog / sheet built on the native <dialog> element: focus is trapped and restored,
 * Esc closes, and the page behind is inert. Controlled via `open` + `onClose`.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  side = "center",
  size = "md",
  hideClose,
  dismissible = true,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "max-h-[calc(100dvh-2rem)] overflow-visible bg-transparent p-0 text-ink opacity-0 backdrop:opacity-0",
        "transition-[opacity,transform,overlay,display] transition-discrete duration-300 ease-(--ease-soft)",
        "open:opacity-100 open:backdrop:opacity-100 starting:open:opacity-0 starting:open:backdrop:opacity-0",
        side !== "right" && widths[size],
        sides[side],
        className,
      )}
    >
      <div className={cn("glass-strong flex max-h-[inherit] flex-col overflow-hidden rounded-[inherit]", side === "right" && "h-full")}>
        <header className="flex items-start gap-3 px-6 pb-2 pt-6">
          {side === "bottom" && <span aria-hidden className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/25 sm:hidden" />}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-ink-muted">
                {description}
              </p>
            )}
          </div>
          {!hideClose && <IconButton label="Close" icon={<X aria-hidden />} size="sm" onClick={onClose} className="-mr-2 -mt-1" />}
        </header>
        {children && <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">{children}</div>}
        {footer && (
          <footer className="flex flex-col-reverse gap-2 px-6 pb-6 pt-3 sm:flex-row sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">{footer}</footer>
        )}
        {!footer && <div className="h-4" />}
      </div>
    </dialog>
  );
}

/** Convenience alias: a bottom sheet on mobile that becomes a centred dialog on larger screens. */
export function Sheet(props: Omit<DialogProps, "side"> & { side?: "bottom" | "right" }) {
  return <Dialog side="bottom" {...props} />;
}
