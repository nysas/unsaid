import { VenetianMask } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";
import { NavBar } from "@/components/nav-bar";

export default function ProfileNotFound() {
  return (
    <>
      <NavBar />
      <main id="main" className="flex min-h-[calc(100dvh-6rem)] items-center justify-center px-4 py-16">
        <GlassPanel padding="lg" className="w-full max-w-md text-center">
          <span className="glass-pebble mx-auto flex size-14 items-center justify-center rounded-full text-accent">
            <VenetianMask aria-hidden className="size-6" />
          </span>
          <h1 className="mt-5 font-display text-3xl italic leading-tight text-ink">No one by that name.</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">This username doesn’t exist — or it changed. Usernames are lowercase letters, numbers and underscores.</p>
          <ButtonLink href="/" className="mt-6">
            Back home
          </ButtonLink>
        </GlassPanel>
      </main>
    </>
  );
}
