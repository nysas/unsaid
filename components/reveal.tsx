"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

export type RevealProps = {
  children: ReactNode;
  /** Seconds to wait before animating (useful for staggering siblings). */
  delay?: number;
  /** Vertical travel in px. */
  y?: number;
  className?: string;
  as?: "div" | "li" | "section";
};

/** Fades and lifts content into view once when scrolled to. Respects reduced motion via MotionConfig. */
export function Reveal({ children, delay = 0, y = 18, className, as = "div" }: RevealProps) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Component>
  );
}
