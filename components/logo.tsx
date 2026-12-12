import Link from "next/link";
import { useId } from "react";
import { cn } from "@/components/cn";

/** The Unsaid mark: a soft glass speech pebble holding an unfinished "…". Uses theme accent colours. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className={cn("shrink-0 drop-shadow-[0_4px_14px_rgb(var(--accent-rgb)/0.45)]", className)}>
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--accent)" }} />
          <stop offset="0.6" style={{ stopColor: "var(--accent-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--accent-3)" }} />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx="0.35" cy="0.15" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M20 3C30.5 3 37 9.6 37 18.4 37 27.2 30.5 33.6 20 33.6c-1.9 0-3.7-.2-5.3-.6L7.6 37c-.9.5-1.9-.3-1.6-1.3l1.5-5C4.6 27.9 3 23.6 3 18.4 3 9.6 9.5 3 20 3Z"
        fill={`url(#${id}-fill)`}
      />
      <path
        d="M20 3C30.5 3 37 9.6 37 18.4 37 27.2 30.5 33.6 20 33.6c-1.9 0-3.7-.2-5.3-.6L7.6 37c-.9.5-1.9-.3-1.6-1.3l1.5-5C4.6 27.9 3 23.6 3 18.4 3 9.6 9.5 3 20 3Z"
        fill={`url(#${id}-shine)`}
      />
      <g fill="var(--accent-ink)" opacity="0.78">
        <circle cx="13.5" cy="18.6" r="2.3" />
        <circle cx="20" cy="18.6" r="2.3" />
        <circle cx="26.5" cy="18.6" r="2.3" opacity="0.45" />
      </g>
    </svg>
  );
}

export type LogoProps = {
  /** Wraps the logo in a link. Pass null to render without a link. Defaults to "/". */
  href?: string | null;
  size?: "sm" | "md" | "lg";
  /** Hide the "unsaid" wordmark (mark only). */
  markOnly?: boolean;
  className?: string;
};

const sizes = { sm: { mark: 26, text: "text-xl" }, md: { mark: 32, text: "text-2xl" }, lg: { mark: 44, text: "text-4xl" } } as const;

/** Logo mark + italic serif wordmark. */
export function Logo({ href = "/", size = "md", markOnly, className }: LogoProps) {
  const content = (
    <>
      <LogoMark size={sizes[size].mark} />
      <span className={cn("font-display italic leading-none tracking-tight text-ink", sizes[size].text, markOnly && "sr-only")}>unsaid</span>
    </>
  );
  const classes = cn("inline-flex items-center gap-2 rounded-full", className);
  if (href === null) return <span className={classes}>{content}</span>;
  return (
    <Link href={href} className={classes} aria-label="Unsaid home">
      {content}
    </Link>
  );
}
