"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/components/cn";

export type ToastTone = "neutral" | "success" | "error" | "info";
export type ToastOptions = { title: ReactNode; description?: ReactNode; tone?: ToastTone; duration?: number };
type ToastItem = ToastOptions & { id: number };

type ToastContextValue = {
  /** Shows a toast and returns its id. Errors are announced assertively; others politely. */
  toast: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const icons = {
  neutral: null,
  success: <CircleCheck aria-hidden className="size-5 text-mint" />,
  error: <CircleAlert aria-hidden className="size-5 text-coral" />,
  info: <Info aria-hidden className="size-5 text-sky" />,
};

/** Hosts toasts for its subtree. Mounted once in the root layout. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((current) => current.filter((item) => item.id !== id)), []);

  const toast = useCallback(
    (options: ToastOptions) => {
      const id = nextId.current++;
      setItems((current) => [...current.slice(-3), { ...options, id }]);
      const duration = options.duration ?? (options.tone === "error" ? 7000 : 4500);
      if (duration > 0) window.setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
        <div aria-live="polite" className="contents">
          <ToastList items={items.filter((item) => item.tone !== "error")} dismiss={dismiss} />
        </div>
        <div aria-live="assertive" className="contents">
          <ToastList items={items.filter((item) => item.tone === "error")} dismiss={dismiss} />
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function ToastList({ items, dismiss }: { items: ToastItem[]; dismiss: (id: number) => void }) {
  return (
    <AnimatePresence initial={false}>
      {items.map((item) => (
        <motion.div
          key={item.id}
          layout
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.18 } }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className={cn("glass-strong pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-pebble py-3 pl-4 pr-2")}
        >
          {icons[item.tone ?? "neutral"] && <span className="mt-0.5">{icons[item.tone ?? "neutral"]}</span>}
          <div className="min-w-0 flex-1 py-0.5">
            <p className="text-sm font-semibold text-ink">{item.title}</p>
            {item.description && <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink-muted">{item.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="Dismiss notification"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-white/10 hover:text-ink"
          >
            <X aria-hidden className="size-4" />
          </button>
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

/** Access `toast()` / `dismiss()`. Must be used under <ToastProvider>. */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within <ToastProvider>");
  return context;
}
