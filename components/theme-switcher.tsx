"use client";

import { Check, Palette } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/components/cn";
import { useTheme } from "@/components/theme-provider";
import { themes, type Theme } from "@/lib/content";
import { themeSwatches } from "@/lib/theme";

/** Small artwork thumbnail for a theme. */
export function ThemeSwatch({ theme, className }: { theme: Theme; className?: string }) {
  const swatch = themeSwatches[theme];
  return (
    <span
      aria-hidden
      className={cn("relative block overflow-hidden bg-black bg-cover bg-[position:70%_65%]", className)}
      style={{ backgroundImage: `url(/themes/${theme}.webp)` }}
    >
      <span
        className="absolute inset-0"
        style={{ background: `radial-gradient(120% 90% at 0% 0%, ${swatch.glow}66, transparent 60%)` }}
      />
      <span className="absolute bottom-1.5 left-1.5 flex gap-1">
        {[swatch.accent, swatch.accent2, swatch.accent3].map((color) => (
          <span key={color} className="size-2.5 rounded-full shadow-[0_0_0_1px_rgb(0_0_0/0.3)]" style={{ background: color }} />
        ))}
      </span>
    </span>
  );
}

export type ThemePickerProps = {
  /** Called after the theme is applied — use it to persist to profile.theme for signed-in users. */
  onChange?: (theme: Theme) => void;
  /** Layout of the options. */
  columns?: 2 | 4;
  className?: string;
  /** Accessible name for the radio group. */
  label?: string;
};

/** Inline theme chooser (native radios → arrow keys work). Good for settings pages. */
export function ThemePicker({ onChange, columns = 2, className, label = "Theme" }: ThemePickerProps) {
  const { theme, setTheme } = useTheme();
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className="sr-only">{label}</legend>
      <div className={cn("grid gap-2.5", columns === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2")}>
        {themes.map((option) => {
          const selected = option.id === theme;
          return (
            <label
              key={option.id}
              className={cn(
                "group relative flex cursor-pointer flex-col gap-2 rounded-pebble p-2 transition duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                selected ? "bg-white/10 shadow-[inset_0_0_0_1.5px_var(--accent)]" : "hover:bg-white/6",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={selected}
                onChange={() => {
                  setTheme(option.id);
                  onChange?.(option.id);
                }}
                className="sr-only"
              />
              <ThemeSwatch theme={option.id} className="aspect-[4/3] w-full rounded-[0.875rem] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]" />
              <span className="flex items-center justify-between gap-1 px-1">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{option.name}</span>
                  <span className="block truncate text-xs text-ink-muted">{option.description}</span>
                </span>
                {selected && <Check aria-hidden className="size-4 shrink-0 text-accent" />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export type ThemeSwitcherProps = {
  onChange?: (theme: Theme) => void;
  /** Which edge of the trigger the popover aligns to. */
  align?: "start" | "end";
  /** Open below (default) or above the trigger, e.g. inside a bottom dock. */
  side?: "bottom" | "top";
  className?: string;
};

/** Glass popover button for switching themes. Esc / outside click close it and restore focus. */
export function ThemeSwitcher({ onChange, align = "end", side = "bottom", className }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const { theme } = useTheme();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    // Move focus to the selected option for keyboard users.
    requestAnimationFrame(() => root.current?.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true }));
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = themes.find((option) => option.id === theme);

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Theme: ${current?.name ?? theme}. Change theme`}
        onClick={() => setOpen((value) => !value)}
        className="glass-pebble flex h-10 items-center gap-2 rounded-full pl-1.5 pr-3 text-sm font-semibold text-ink transition active:scale-[0.97] hover:bg-white/12"
      >
        <ThemeSwatch theme={theme} className="size-7 rounded-full [&>span:last-child]:hidden" />
        <Palette aria-hidden className="size-4 text-ink-muted" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label="Choose a theme"
            initial={{ opacity: 0, scale: 0.95, y: side === "bottom" ? -6 : 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: side === "bottom" ? -4 : 4, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={cn(
              "glass-strong absolute z-50 w-[min(20rem,calc(100vw-2rem))] rounded-glass p-3",
              side === "bottom" ? "top-full mt-3" : "bottom-full mb-3",
              align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left",
            )}
          >
            {/* Nested inside the nav's backdrop-filter, the popover can't blur the page, so back it with a solid layer. */}
            <div aria-hidden className="absolute inset-0 -z-10 rounded-[inherit] bg-[rgb(14_12_22/0.85)]" />
            <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">Theme</p>
            <ThemePicker
              onChange={(next) => {
                onChange?.(next);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
