"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <GlassPanel padding="lg" className="w-full text-center" role="alert">
        <h1 className="font-display text-3xl italic text-ink">We couldn’t load this profile.</h1>
        <p className="mt-3 text-[0.9375rem] text-ink-muted">It’s probably temporary. Try again in a moment.</p>
        <Button className="mt-6" onClick={() => retry()} leadingIcon={<RotateCw aria-hidden />}>
          Try again
        </Button>
      </GlassPanel>
    </main>
  );
}
