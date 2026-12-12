"use client";

import { LifeBuoy, LogOut, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";
import { signOut } from "@/lib/auth-actions";

/**
 * Error boundary body for /space routes. A valid session whose profile couldn't be loaded lands here too
 * (`ProfileUnavailableError`): the person can retry or sign out, but is never bounced to /login, which would
 * redirect straight back to /space.
 */
export function RouteError({ error, retry, title = "Something went quiet." }: { error: unknown; retry: () => void; title?: string }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <GlassPanel padding="lg" className="w-full max-w-md text-center" role="alert">
        <span className="glass-pebble mx-auto flex size-14 items-center justify-center rounded-full text-accent">
          <LifeBuoy aria-hidden className="size-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl italic leading-tight text-ink">{title}</h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
          That didn’t load. You’re still signed in and it’s probably temporary — try again in a moment.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button onClick={() => retry()} leadingIcon={<RotateCw aria-hidden />}>
            Try again
          </Button>
          <form action={signOut}>
            <Button type="submit" variant="secondary" fullWidth leadingIcon={<LogOut aria-hidden />}>
              Sign out
            </Button>
          </form>
        </div>
      </GlassPanel>
    </div>
  );
}
