"use client";

import { Star } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/components/cn";

const sizes = { sm: "size-4", md: "size-6", lg: "size-8" } as const;

export type StarRatingProps = {
  /** Current value (0–5). Read-only ratings may be fractional, e.g. 4.3. */
  value: number;
  /** Makes the rating interactive. Omit for a read-only display. */
  onChange?: (value: number) => void;
  /** Accessible group label for interactive ratings. */
  label?: string;
  /** Submits the value under this name (interactive only). */
  name?: string;
  max?: number;
  size?: keyof typeof sizes;
  /** Text labels per star, used for screen readers and the visible caption. */
  captions?: string[];
  showCaption?: boolean;
  className?: string;
};

const defaultCaptions = ["Not helpful", "A little helpful", "Helpful", "Very helpful", "Exactly what I needed"];

/**
 * Star rating. Interactive mode uses native radio inputs (arrow keys work, form-submittable);
 * read-only mode renders a single image with an accessible "Rated x out of 5" label.
 */
export function StarRating({ value, onChange, label = "Rating", name, max = 5, size = "md", captions = defaultCaptions, showCaption, className }: StarRatingProps) {
  const [hover, setHover] = useState<number | null>(null);
  const groupName = useId();

  if (!onChange) {
    const rounded = Math.round(value * 10) / 10;
    return (
      <span role="img" aria-label={`Rated ${rounded} out of ${max}`} className={cn("inline-flex items-center gap-0.5", className)}>
        {Array.from({ length: max }, (_, i) => {
          const fill = Math.max(0, Math.min(1, value - i));
          return (
            <span key={i} className={cn("relative inline-block", sizes[size])} aria-hidden>
              <Star className={cn("absolute inset-0 text-white/25", sizes[size])} strokeWidth={1.6} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn("fill-honey text-honey drop-shadow-[0_0_6px_rgb(255_217_143/0.5)]", sizes[size])} strokeWidth={1.6} />
              </span>
            </span>
          );
        })}
      </span>
    );
  }

  const shown = hover ?? value;
  return (
    <div className={cn("inline-flex flex-col gap-1.5", className)}>
      <div role="radiogroup" aria-label={label} className="inline-flex items-center gap-1" onPointerLeave={() => setHover(null)}>
        {Array.from({ length: max }, (_, i) => {
          const starValue = i + 1;
          const active = starValue <= shown;
          return (
            <label
              key={starValue}
              onPointerEnter={() => setHover(starValue)}
              className="group relative cursor-pointer rounded-full p-1 transition-transform duration-200 ease-(--ease-spring) hover:scale-110 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent active:scale-95"
            >
              <input
                type="radio"
                name={name ?? groupName}
                value={starValue}
                checked={value === starValue}
                onChange={() => onChange(starValue)}
                className="sr-only"
                aria-label={`${starValue} ${starValue === 1 ? "star" : "stars"}${captions[i] ? ` — ${captions[i]}` : ""}`}
              />
              <Star
                aria-hidden
                strokeWidth={1.6}
                className={cn(
                  "transition-colors duration-150",
                  sizes[size],
                  active ? "fill-honey text-honey drop-shadow-[0_0_8px_rgb(255_217_143/0.55)]" : "text-white/35",
                )}
              />
            </label>
          );
        })}
      </div>
      {showCaption && (
        <span className="min-h-5 text-sm text-ink-muted" aria-hidden>
          {shown > 0 ? captions[shown - 1] : "Tap a star to rate"}
        </span>
      )}
    </div>
  );
}
