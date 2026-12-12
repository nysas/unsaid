import type { CSSProperties } from "react";

/** Seeded PRNG so decorations are identical on every render (no hydration drift). */
function random(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const vars = (values: Record<string, string | number>) => values as CSSProperties;

const rngStars = random(7);
const stars = Array.from({ length: 70 }, () => ({
  x: rngStars() * 100,
  y: rngStars() * 100,
  size: 1 + rngStars() * 1.8,
  d: 3 + rngStars() * 5,
  delay: rngStars() * 6,
}));
const sparkles = [
  { x: 12, y: 18, size: 14, d: 5, delay: 0.5 },
  { x: 82, y: 12, size: 18, d: 6.5, delay: 2 },
  { x: 64, y: 44, size: 11, d: 4.5, delay: 3.2 },
  { x: 28, y: 76, size: 13, d: 7, delay: 1.4 },
];

const rngPetals = random(21);
const petals = Array.from({ length: 14 }, (_, i) => ({
  x: rngPetals() * 100,
  size: 14 + rngPetals() * 18,
  d: 20 + rngPetals() * 16,
  delay: -rngPetals() * 30,
  sway: (rngPetals() - 0.5) * 180,
  spin: 180 + rngPetals() * 260,
  hue: i % 3,
}));

const rngBubbles = random(42);
const bubbles = Array.from({ length: 22 }, () => ({
  x: rngBubbles() * 100,
  size: 4 + rngBubbles() * 12,
  d: 14 + rngBubbles() * 16,
  delay: -rngBubbles() * 28,
  sway: (rngBubbles() - 0.5) * 60,
}));

const rngPollen = random(99);
const pollen = Array.from({ length: 18 }, () => ({
  x: rngPollen() * 100,
  size: 2 + rngPollen() * 3,
  d: 16 + rngPollen() * 14,
  delay: -rngPollen() * 26,
  sway: (rngPollen() - 0.5) * 80,
}));

function Sparkle({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 0 C12.6 7.5 16.5 11.4 24 12 C16.5 12.6 12.6 16.5 12 24 C11.4 16.5 7.5 12.6 0 12 C7.5 11.4 11.4 7.5 12 0Z" fill="white" opacity="0.9" />
    </svg>
  );
}

function Daisy({ size, className, style }: { size: number; className?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className={className} style={style}>
      <g transform="translate(50 50)">
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx="0" cy="-26" rx="7.5" ry="22" fill="#fff8ea" opacity="0.92" transform={`rotate(${i * 30})`} />
        ))}
        <circle r="13" fill="#ffc94d" />
        <circle r="13" fill="url(#daisy-center)" />
      </g>
      <defs>
        <radialGradient id="daisy-center" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
          <stop offset="1" stopColor="#d98e04" stopOpacity="0.6" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function Bee() {
  return (
    <svg width="44" height="36" viewBox="0 0 44 36" aria-hidden className="anim-bee-bob drop-shadow-[0_0_10px_rgb(255_217_143/0.5)]">
      <g className="anim-wing" opacity="0.75">
        <ellipse cx="18" cy="9" rx="7" ry="9" fill="#eef6ff" fillOpacity="0.55" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.8" />
        <ellipse cx="26" cy="10" rx="6" ry="8" fill="#eef6ff" fillOpacity="0.45" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.8" />
      </g>
      <ellipse cx="22" cy="22" rx="13" ry="9" fill="#f6c453" />
      <path d="M17 13.5 v17 M23 13 v18 M29 14.5 v15" stroke="#3a2a10" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <circle cx="36" cy="21" r="5.5" fill="#3a2a10" />
      <circle cx="38" cy="19.5" r="1.2" fill="#fff" />
      <path d="M8.5 22 l-4 1.5" stroke="#3a2a10" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Petal({ hue, size }: { hue: number; size: number }) {
  const colors = [
    ["#f8c6ea", "#b98cf0"],
    ["#dcc0ff", "#8f6fe0"],
    ["#ffd0e4", "#e08abf"],
  ][hue];
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 20 28" aria-hidden>
      <defs>
        <linearGradient id={`petal-${hue}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colors[0]} stopOpacity="0.95" />
          <stop offset="1" stopColor={colors[1]} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <path d="M10 0 C17 6 20 14 15 22 C13 25 11.5 27 10 28 C8.5 27 7 25 5 22 C0 14 3 6 10 0Z" fill={`url(#petal-${hue})`} />
      <path d="M10 3 C12.5 9 12 17 10 25" stroke="white" strokeOpacity="0.55" strokeWidth="0.8" fill="none" />
    </svg>
  );
}

/**
 * Fixed, themed backdrop: near-black base, drifting aurora blobs, the theme's artwork
 * (vignetted so content stays readable) and light CSS/SVG decorations per theme.
 * Theme switching is pure CSS via <html data-theme>, so this stays a Server Component.
 * All motion stops under prefers-reduced-motion.
 */
export function AppBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-void">
      {/* Aurora blobs */}
      <div className="blob absolute -left-[20vmax] -top-[25vmax] size-[70vmax] animate-drift-a rounded-full bg-[radial-gradient(closest-side,var(--blob-1),transparent)]" />
      <div className="blob absolute -right-[25vmax] top-[10vh] size-[65vmax] animate-drift-b rounded-full bg-[radial-gradient(closest-side,var(--blob-2),transparent)]" />
      <div className="blob absolute -bottom-[30vmax] left-[10vw] size-[75vmax] animate-drift-c rounded-full bg-[radial-gradient(closest-side,var(--blob-3),transparent)]" />
      <div className="blob absolute left-[35vw] top-[30vh] size-[45vmax] animate-drift-b rounded-full bg-[radial-gradient(closest-side,var(--blob-4),transparent)] opacity-70" />

      {/* Theme artwork, anchored bottom-right like the source images. Screen blending drops its black
          background so it merges with the aurora; masks soften the left and top edges. */}
      <div className="absolute inset-0 opacity-40 mix-blend-screen sm:opacity-75 lg:opacity-100">
        <div
          className="bg-art absolute -bottom-[2%] -right-[4%] aspect-[1050/1312] h-[104%] bg-cover bg-no-repeat lg:h-[112%]"
          style={{
            maskImage: "linear-gradient(to right, transparent, #000 45%), linear-gradient(to bottom, transparent, #000 35%)",
            WebkitMaskImage: "linear-gradient(to right, transparent, #000 45%), linear-gradient(to bottom, transparent, #000 35%)",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        />
      </div>

      {/* Orbit: twinkling stars, sparkles, shooting stars */}
      <div className="deco deco-orbit absolute inset-0">
        {stars.map((star, i) => (
          <span
            key={i}
            className="anim-twinkle absolute rounded-full bg-white shadow-[0_0_6px_rgb(205_191_255/0.9)]"
            style={vars({ left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size, "--d": `${star.d}s`, "--delay": `${star.delay}s` })}
          />
        ))}
        {sparkles.map((sparkle, i) => (
          <span
            key={i}
            className="anim-twinkle absolute drop-shadow-[0_0_8px_rgb(205_191_255/0.9)]"
            style={vars({ left: `${sparkle.x}%`, top: `${sparkle.y}%`, "--d": `${sparkle.d}s`, "--delay": `${sparkle.delay}s` })}
          >
            <Sparkle size={sparkle.size} />
          </span>
        ))}
        <span className="anim-shooting absolute right-[8%] top-[14%] h-px w-40 bg-gradient-to-l from-transparent via-white to-transparent" style={vars({ "--delay": "4s" })} />
        <span className="anim-shooting absolute right-[30%] top-[6%] h-px w-28 bg-gradient-to-l from-transparent via-[#cdbfff] to-transparent" style={vars({ "--delay": "11s" })} />
      </div>

      {/* Meadow: drifting bee, rising pollen, swaying daisies at the edges */}
      <div className="deco deco-meadow absolute inset-0">
        {pollen.map((mote, i) => (
          <span
            key={i}
            className="anim-rise absolute bottom-[-2vh] rounded-full bg-[#ffd98f] shadow-[0_0_8px_rgb(255_217_143/0.9)]"
            style={vars({ left: `${mote.x}%`, width: mote.size, height: mote.size, "--d": `${mote.d}s`, "--delay": `${mote.delay}s`, "--sway": `${mote.sway}px` })}
          />
        ))}
        <Daisy size={120} className="anim-sway absolute -bottom-6 -left-8 opacity-50 blur-[1px]" style={vars({ "--d": "7s" })} />
        <Daisy size={70} className="anim-sway absolute bottom-[18%] -left-4 opacity-35 blur-[2px]" style={vars({ "--d": "9s", "--delay": "-2s" })} />
        <Daisy size={56} className="anim-sway absolute -right-3 top-[22%] opacity-30 blur-[1.5px]" style={vars({ "--d": "8s", "--delay": "-4s" })} />
        <div className="anim-bee absolute left-0 top-0">
          <Bee />
        </div>
      </div>

      {/* Bloom: falling glass petals */}
      <div className="deco deco-bloom absolute inset-0">
        {petals.map((petal, i) => (
          <span
            key={i}
            className="anim-fall absolute top-0 drop-shadow-[0_0_10px_rgb(248_198_234/0.45)]"
            style={vars({ left: `${petal.x}%`, "--d": `${petal.d}s`, "--delay": `${petal.delay}s`, "--sway": `${petal.sway}px`, "--spin": `${petal.spin}deg` })}
          >
            <Petal hue={petal.hue} size={petal.size} />
          </span>
        ))}
      </div>

      {/* Tide: rising bubbles and caustic light */}
      <div className="deco deco-tide absolute inset-0">
        <div
          className="anim-caustic absolute -inset-[10%] mix-blend-screen"
          style={{
            background:
              "radial-gradient(40% 18% at 30% 20%, rgb(169 220 255 / 0.10), transparent 70%), radial-gradient(30% 14% at 70% 35%, rgb(166 243 225 / 0.08), transparent 70%), radial-gradient(35% 16% at 45% 65%, rgb(169 220 255 / 0.07), transparent 70%)",
          }}
        />
        {bubbles.map((bubble, i) => (
          <span
            key={i}
            className="anim-rise absolute bottom-[-3vh] rounded-full bg-[radial-gradient(circle_at_30%_30%,rgb(255_255_255/0.8),rgb(169_220_255/0.12)_45%,transparent_70%)] shadow-[inset_0_0_0_1px_rgb(169_220_255/0.45),0_0_10px_rgb(169_220_255/0.35)]"
            style={vars({ left: `${bubble.x}%`, width: bubble.size, height: bubble.size, "--d": `${bubble.d}s`, "--delay": `${bubble.delay}s`, "--sway": `${bubble.sway}px` })}
          />
        ))}
      </div>

      {/* Readability vignettes + subtle grain */}
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(130%_100%_at_20%_30%,transparent_40%,rgb(0_0_0/0.55))]" />
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
