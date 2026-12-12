"use client";

import { EyeOff, HeartHandshake, Phone } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Callout } from "@/components/callout";
import { cn } from "@/components/cn";
import { crisisLines, detectSafetyConcerns } from "@/components/safety-check";

const reveal = {
  initial: { opacity: 0, height: 0, y: -4 },
  animate: { opacity: 1, height: "auto", y: 0 },
  exit: { opacity: 0, height: 0, y: -4 },
  transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const },
};

export type PrivacyWarningProps = {
  /** Text to scan with lib/content `contactInfo`. The warning shows only when it matches. */
  text?: string;
  /** Force visibility instead of scanning text. */
  show?: boolean;
  className?: string;
};

/** Warns (politely, live) when a draft contains contact details or handles that could identify someone. */
export function PrivacyWarning({ text, show, className }: PrivacyWarningProps) {
  const visible = show ?? detectSafetyConcerns(text).contactInfo;
  return (
    <div role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div {...reveal} className="overflow-hidden">
            <Callout tone="warning" icon={<EyeOff aria-hidden />} title="This might identify someone" className={cn("mt-1", className)}>
              It looks like there’s an email, phone number, @handle or social link here. To keep everyone anonymous — including you — please
              remove it before posting.
            </Callout>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export type CrisisSupportProps = {
  /** When provided, the callout only appears if the text matches lib/content `crisisLanguage`. */
  text?: string;
  /** Force visibility (e.g. on the guidelines page). Defaults to true when no text is given. */
  show?: boolean;
  /** "card" = full callout; "compact" = one-line strip suitable for footers. */
  variant?: "card" | "compact";
  className?: string;
};

/** Points people to Tele-MANAS (14416) and emergency services (112). */
export function CrisisSupport({ text, show, variant = "card", className }: CrisisSupportProps) {
  const visible = show ?? (text === undefined ? true : detectSafetyConcerns(text).crisis);

  if (variant === "compact") {
    if (!visible) return null;
    return (
      <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted", className)}>
        <HeartHandshake aria-hidden className="size-4 text-accent" />
        <span>Need to talk to someone right now?</span>
        <a href={crisisLines.teleManas.href} className="font-semibold text-accent underline-offset-4 hover:underline">
          Tele-MANAS {crisisLines.teleManas.number}
        </a>
        <span aria-hidden>·</span>
        <a href={crisisLines.emergency.href} className="font-semibold text-coral underline-offset-4 hover:underline">
          Emergency {crisisLines.emergency.number}
        </a>
      </p>
    );
  }

  const body = (
    <Callout
      tone="accent"
      icon={<HeartHandshake aria-hidden />}
      title="You don’t have to carry this alone"
      className={className}
      action={
        <>
          <a
            href={crisisLines.teleManas.href}
            className="pebble-accent inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-[0.97]"
          >
            <Phone aria-hidden className="size-4" /> Call Tele-MANAS {crisisLines.teleManas.number}
          </a>
          <a
            href={crisisLines.emergency.href}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[rgb(255_169_163/0.14)] px-4 text-sm font-semibold text-coral shadow-[inset_0_0_0_1px_rgb(255_169_163/0.32)] transition active:scale-[0.97]"
          >
            <Phone aria-hidden className="size-4" /> Emergency {crisisLines.emergency.number}
          </a>
        </>
      }
    >
      If you’re thinking about ending your life or hurting yourself, please reach out now. Tele-MANAS is free, confidential and available
      24×7 across India ({crisisLines.teleManas.number} or {crisisLines.teleManas.alt}). If you’re in immediate danger, call{" "}
      {crisisLines.emergency.number}. Peers here care, but they can’t keep you safe in an emergency.
    </Callout>
  );

  if (text === undefined && show === undefined) return body;
  return (
    <div role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div {...reveal} className="overflow-hidden">
            {body}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Convenience: privacy + crisis notices for a draft. Place directly under a Textarea. */
export function ContentSafetyNotices({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <CrisisSupport text={text} />
      <PrivacyWarning text={text} />
    </div>
  );
}
