"use client";

import { Shuffle } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { cn } from "@/components/cn";

const presets = ["aurora", "ember", "willow", "comet", "lantern", "pebble", "harbor", "moss"];

const randomSeed = () => Math.random().toString(36).slice(2, 10).replace(/[^a-z0-9]/g, "a") || "seed";

/**
 * Chooses the abstract mark shown next to a username. The value is stored as `profiles.avatar_seed`
 * (`[a-z0-9_]{1,40}`); it starts as the signup username and is unaffected by later renames.
 */
export function AvatarPicker({
  username,
  initial,
  value,
  onChange,
  name,
}: {
  username: string;
  /** The seed already saved on the profile, always offered first. */
  initial: string;
  value: string;
  onChange: (seed: string) => void;
  name?: string;
}) {
  const [options, setOptions] = useState(() => [initial, ...presets.filter((seed) => seed !== initial)].slice(0, 8));

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">Your mark</legend>
      <p className="-mt-1 mb-3 text-[0.8125rem] leading-relaxed text-ink-muted">A generated glyph — never a photo. It’s shown next to everything you share.</p>
      <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
        {options.map((seed) => {
          const selected = seed === value;
          return (
            <label
              key={seed}
              className={cn(
                "relative flex cursor-pointer items-center justify-center rounded-full p-1.5 transition duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                selected ? "bg-white/12 shadow-[inset_0_0_0_2px_var(--accent)]" : "hover:bg-white/8",
              )}
            >
              <input type="radio" name={name ?? "avatar_seed"} value={seed} checked={selected} onChange={() => onChange(seed)} className="sr-only" />
              <Avatar username={username} seed={seed} size="md" decorative />
              <span className="sr-only">Mark {seed}</span>
            </label>
          );
        })}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-3"
        leadingIcon={<Shuffle aria-hidden />}
        onClick={() => {
          const fresh = Array.from({ length: 8 }, randomSeed);
          setOptions(fresh);
          onChange(fresh[0]);
        }}
      >
        Shuffle
      </Button>
    </fieldset>
  );
}
