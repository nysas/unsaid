"use client";

import { motion } from "motion/react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CountBadge } from "@/components/badge";
import { cn } from "@/components/cn";

export type TabItem = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Optional count bubble, e.g. unread replies. */
  count?: number;
  content: ReactNode;
  disabled?: boolean;
};

export type TabsProps = {
  tabs: readonly TabItem[];
  /** Accessible name for the tab list. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  fullWidth?: boolean;
  className?: string;
  panelClassName?: string;
};

/** WAI-ARIA tabs with automatic activation, roving focus and an animated glass indicator. */
export function Tabs({ tabs, label, value, defaultValue, onValueChange, fullWidth, className, panelClassName }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue ?? tabs[0]?.id);
  const active = value ?? internal;
  const baseId = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const enabled = tabs.filter((tab) => !tab.disabled);

  function select(id: string) {
    if (value === undefined) setInternal(id);
    onValueChange?.(id);
  }

  function onKeyDown(event: KeyboardEvent) {
    const index = enabled.findIndex((tab) => tab.id === active);
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % enabled.length;
    if (event.key === "ArrowLeft") next = (index - 1 + enabled.length) % enabled.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = enabled.length - 1;
    if (next === null) return;
    event.preventDefault();
    select(enabled[next].id);
    refs.current[enabled[next].id]?.focus();
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={cn("glass-subtle inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]", fullWidth ? "flex w-full" : "w-fit")}
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                refs.current[tab.id] = node;
              }}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => select(tab.id)}
              className={cn(
                "relative inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-40 [&_svg]:size-4",
                fullWidth && "flex-1",
                selected ? "text-ink" : "text-ink-muted hover:text-ink",
              )}
            >
              {selected && (
                <motion.span
                  layoutId={`${baseId}-indicator`}
                  aria-hidden
                  className="glass-pebble absolute inset-0 rounded-full"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative inline-flex items-center gap-2">
                {tab.icon}
                {tab.label}
                {tab.count ? <CountBadge count={tab.count} /> : null}
              </span>
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${baseId}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className={cn("mt-5 rounded-glass focus-visible:outline-offset-4", panelClassName)}
        >
          {tab.id === active && tab.content}
        </div>
      ))}
    </div>
  );
}
