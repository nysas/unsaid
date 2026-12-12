import { LifeBuoy, LogOut, RotateCw } from "lucide-react";
import { Button, ButtonLink } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";
import { signOut } from "@/lib/auth-actions";

/** Shown by the /space layout when someone is signed in but their profile row can't be loaded. Never redirects to /login. */
export function ProfileUnavailable({ missing }: { missing: boolean }) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center px-4 py-10">
      <GlassPanel padding="lg" className="w-full max-w-md text-center" role="alert">
        <span className="glass-pebble mx-auto flex size-14 items-center justify-center rounded-full text-accent">
          <LifeBuoy aria-hidden className="size-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl italic leading-tight text-ink">We couldn’t load your profile.</h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
          {missing
            ? "You’re signed in, but we can’t find a profile for this account. If you recently deleted your account, sign out. Otherwise try again in a moment."
            : "You’re still signed in — this is a hiccup on our side. Try again in a moment."}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonLink href="/space" leadingIcon={<RotateCw aria-hidden />}>
            Try again
          </ButtonLink>
          <form action={signOut}>
            <Button type="submit" variant="secondary" fullWidth leadingIcon={<LogOut aria-hidden />}>
              Sign out
            </Button>
          </form>
        </div>
      </GlassPanel>
    </main>
  );
}
