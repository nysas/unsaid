import { ArrowLeft, Wind } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";
import { NavBar } from "@/components/nav-bar";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <NavBar />
      <main id="main" className="flex min-h-[calc(100dvh-6rem)] items-center justify-center px-4 py-16">
        <GlassPanel padding="lg" className="w-full max-w-md text-center">
          <span className="glass-pebble mx-auto flex size-14 items-center justify-center rounded-full text-accent">
            <Wind aria-hidden className="size-6" />
          </span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">404</p>
          <h1 className="mt-2 font-display text-4xl italic leading-tight tracking-tight text-ink">Nothing was said here.</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
            This page doesn’t exist — or it drifted away. Let’s get you somewhere familiar.
          </p>
          <ButtonLink href="/" className="mt-7" leadingIcon={<ArrowLeft aria-hidden />}>
            Back home
          </ButtonLink>
        </GlassPanel>
      </main>
    </>
  );
}
