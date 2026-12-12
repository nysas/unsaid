import { Wind } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";

export default function SpaceNotFound() {
  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <GlassPanel padding="lg" className="w-full max-w-md text-center">
        <span className="glass-pebble mx-auto flex size-14 items-center justify-center rounded-full text-accent">
          <Wind aria-hidden className="size-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl italic leading-tight text-ink">Nothing was said here.</h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
          We couldn’t find that. It may have been deleted, or the link may be mistyped.
        </p>
        <ButtonLink href="/space" className="mt-6">
          Back to browse
        </ButtonLink>
      </GlassPanel>
    </div>
  );
}
