import { useId } from "react";
import { cn } from "@/components/cn";

const palette = ["#cdbfff", "#aebcff", "#ffc0dd", "#aef0d6", "#ffd98f", "#a9dcff", "#f2b8ff", "#c6e8b0", "#ffcfb8"];
const patterns = ["orbit", "petals", "waves", "constellation", "rings", "pebbles"] as const;

/** FNV-1a hash — fast, stable across server and client. */
function hash(input: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic glyph recipe for a username. Exported for previews/tests. */
export function avatarGlyph(username: string) {
  const seed = hash(username.toLowerCase());
  const pick = (shift: number, length: number) => (seed >>> shift) % length;
  const a = pick(0, palette.length);
  let b = pick(5, palette.length);
  if (b === a) b = (b + 3) % palette.length;
  return {
    from: palette[a],
    to: palette[b],
    pattern: patterns[pick(10, patterns.length)],
    rotation: pick(14, 12) * 30,
    variant: pick(20, 3),
  };
}

const sizes = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80 } as const;

export type AvatarProps = {
  username: string;
  /** Draws the glyph from this seed instead of the username (profiles keep their own `avatar_seed`). */
  seed?: string;
  size?: keyof typeof sizes;
  /** Hide from assistive tech when the username is already shown next to it. */
  decorative?: boolean;
  className?: string;
};

/**
 * Abstract avatar generated from a username — never a photo. The same username always
 * produces the same glyph, so people can recognise each other without revealing identity.
 */
export function Avatar({ username, seed, size = "md", decorative, className }: AvatarProps) {
  const id = useId().replace(/:/g, "");
  const { from, to, pattern, rotation, variant } = avatarGlyph(seed || username);
  const px = sizes[size];
  const stroke = "rgb(255 255 255 / 0.85)";
  const soft = "rgb(255 255 255 / 0.45)";

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${username}’s avatar`}
      aria-hidden={decorative || undefined}
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full shadow-[0_6px_16px_-6px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(255_255_255/0.25)]",
        className,
      )}
      style={{ width: px, height: px }}
    >
      <svg viewBox="0 0 64 64" width={px} height={px} aria-hidden>
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
          <radialGradient id={`${id}-shine`} cx="0.35" cy="0.2" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.65" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="64" height="64" fill={`url(#${id}-bg)`} />
        <rect width="64" height="64" fill="rgb(20 14 40 / 0.28)" />
        <g transform={`rotate(${rotation} 32 32)`} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round">
          {pattern === "orbit" && (
            <>
              <ellipse cx="32" cy="32" rx="22" ry={8 + variant * 3} stroke={soft} />
              <circle cx="32" cy="32" r="7" fill={stroke} stroke="none" />
              <circle cx="52" cy="30" r="3" fill={stroke} stroke="none" />
            </>
          )}
          {pattern === "petals" &&
            Array.from({ length: 5 + variant }, (_, i) => (
              <ellipse key={i} cx="32" cy="19" rx="5.5" ry="12" fill="rgb(255 255 255 / 0.28)" stroke={soft} transform={`rotate(${(360 / (5 + variant)) * i} 32 32)`} />
            ))}
          {pattern === "waves" &&
            [0, 1, 2].map((i) => <path key={i} d={`M6 ${22 + i * 10} q 6.5 -${6 + variant * 2} 13 0 t 13 0 t 13 0 t 13 0`} stroke={i === 1 ? stroke : soft} />)}
          {pattern === "constellation" && (
            <>
              <path d="M14 42 L26 22 L40 30 L50 14" stroke={soft} strokeWidth="1.6" />
              {[
                [14, 42],
                [26, 22],
                [40, 30],
                [50, 14],
                [36 + variant * 4, 48],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={i === 1 ? 4 : 2.6} fill={stroke} stroke="none" />
              ))}
            </>
          )}
          {pattern === "rings" &&
            [8, 15, 22].map((r, i) => <circle key={r} cx={32 + variant * 2} cy={32 - variant * 2} r={r} stroke={i === 0 ? stroke : soft} strokeDasharray={i === 2 ? "4 6" : undefined} />)}
          {pattern === "pebbles" && (
            <>
              <circle cx="24" cy="26" r="11" fill="rgb(255 255 255 / 0.32)" stroke={soft} />
              <circle cx="40" cy="38" r={8 + variant} fill="rgb(255 255 255 / 0.22)" stroke={stroke} />
              <circle cx="44" cy="20" r="3.5" fill={stroke} stroke="none" />
            </>
          )}
        </g>
        <rect width="64" height="64" fill={`url(#${id}-shine)`} />
      </svg>
    </span>
  );
}
