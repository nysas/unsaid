import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GlassPanel } from "@/components/glass-panel";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "@/components/space/onboarding-form";
import { CrisisSupport } from "@/components/safety";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Welcome" };

/** First-run setup, outside the app shell. Already-onboarded people are sent on to /space. */
export default async function WelcomePage() {
  const { profile } = await requireProfile("/space/welcome");
  if (profile.onboarded) redirect("/space");

  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      <Logo href={null} className="mb-8 self-center" />
      <GlassPanel padding="lg" className="flex flex-col gap-8">
        <header className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">Welcome, {profile.username}</p>
          <h1 className="mt-2 font-display text-4xl italic leading-tight tracking-tight text-ink sm:text-5xl">Make it yours.</h1>
          <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-ink-muted">
            A couple of quick choices, then you’re in. Nothing here is permanent, and none of it reveals who you are.
          </p>
        </header>
        <OnboardingForm username={profile.username} avatarSeed={profile.avatar_seed} bio={profile.bio} />
      </GlassPanel>
      <CrisisSupport variant="compact" className="mt-8" />
    </main>
  );
}
