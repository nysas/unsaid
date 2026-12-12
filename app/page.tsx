import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Coffee,
  Cpu,
  EyeOff,
  Feather,
  Flag,
  GraduationCap,
  HandHeart,
  Heart,
  HeartHandshake,
  House,
  Inbox,
  LifeBuoy,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  UserRound,
  VenetianMask,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Tag } from "@/components/chip";
import { GlassPanel } from "@/components/glass-panel";
import { HeroPreview } from "@/components/landing/hero-preview";
import { SafetyDemo } from "@/components/landing/safety-demo";
import { NavBar } from "@/components/nav-bar";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { ThemePicker } from "@/components/theme-switcher";
import { domains, feedbackTags, preferences, type Domain } from "@/lib/content";

export const metadata: Metadata = {
  title: { absolute: "Unsaid — Some things are easier to say when nobody knows who you are" },
};

const domainDetails: Record<Domain, { icon: LucideIcon; blurb: string }> = {
  relationships: { icon: Heart, blurb: "Crushes, breakups, falling out, finding your people." },
  family: { icon: House, blurb: "Expectations, distance, conflict and care at home." },
  education: { icon: GraduationCap, blurb: "Exams, courses, campus life and choosing a path." },
  career: { icon: Briefcase, blurb: "First jobs, burnout, switching tracks, office politics." },
  technology: { icon: Cpu, blurb: "Screens, socials, online life and digital overwhelm." },
  money: { icon: Wallet, blurb: "Budgets, debt, earning, and money talk with others." },
  lifestyle: { icon: Coffee, blurb: "Health habits, sleep, moving cities, everyday living." },
  growth: { icon: Sprout, blurb: "Confidence, purpose, habits and becoming yourself." },
};

const steps: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: VenetianMask,
    title: "Arrive as nobody in particular",
    body: "Sign up with an email only you see and a username that isn’t your name. Your avatar is a generated glyph — never a photo.",
  },
  {
    icon: Feather,
    title: "Ask what’s on your mind",
    body: "Pick one of eight topics and who you’d like to hear from. We check your draft for anything that could identify you before it goes out.",
  },
  {
    icon: Inbox,
    title: "Hear from people who get it",
    body: "Your question reaches repliers who chose that topic. Perspectives land in your inbox — no public likes, no follower counts.",
  },
  {
    icon: Star,
    title: "Close the loop kindly",
    body: "Rate what helped and tag why. Good feedback earns repliers the Qualified badge, so the most caring voices rise.",
  },
];

const safety: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: EyeOff, title: "Anonymous by design", body: "No real names, photos or follower graphs. Emails stay private and are never shown." },
  { icon: ShieldCheck, title: "Identifying details flagged", body: "Emails, phone numbers, @handles and social links are caught as you type." },
  { icon: LifeBuoy, title: "Help is one tap away", body: "If a post suggests someone may be at risk, we surface Tele-MANAS (14416) and emergency (112) lines." },
  { icon: Flag, title: "Report anything off", body: "Harassment, spam or someone in danger — reports are reviewed and acted on." },
];

export default function LandingPage() {
  return (
    <>
      <a href="#main" className="pebble-accent fixed left-4 top-4 z-[70] -translate-y-24 rounded-full px-4 py-2 text-sm font-semibold transition focus:translate-y-0">
        Skip to content
      </a>
      <NavBar />

      <main id="main" className="overflow-x-clip">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-28 lg:pt-24">
          <Reveal>
            <span className="glass-pebble inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink">
              <Sparkles aria-hidden className="size-3.5 text-accent" /> Anonymous peer support
            </span>
            <h1 className="mt-6 font-display text-[2.75rem] italic leading-[1.02] tracking-tight text-ink text-glow sm:text-6xl lg:text-7xl">
              Some things are easier to say when <span className="text-accent-gradient">nobody knows who you are.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-muted sm:text-lg">
              Unsaid is a quiet place to ask about the things that weigh on you — and hear back from real people who’ve been there. No names. No
              photos. No followers. Just honest perspective.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/signup" size="lg" trailingIcon={<ArrowRight aria-hidden />}>
                Start anonymously
              </ButtonLink>
              <ButtonLink href="#how-it-works" size="lg" variant="secondary">
                See how it works
              </ButtonLink>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
              {["Free to use", "No real names", "Kindness first"].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]" />
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.15} className="pb-6 lg:pl-6">
            <HeroPreview />
          </Reveal>
        </section>

        {/* Roles */}
        <section aria-labelledby="roles-title" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Two ways to show up</p>
            <h2 id="roles-title" className="mt-3 font-display text-4xl italic leading-tight tracking-tight sm:text-5xl">
              Some days you need to ask. Other days, you’re the answer.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <Reveal>
              <RoleCard
                icon={Feather}
                role="Asker"
                title="Say the thing you haven’t said."
                points={[
                  "Ask about anything across eight everyday topics.",
                  "Choose who you’d like to hear from — lived experience, trusted voices or a mix.",
                  "Thank repliers with ratings and feedback tags.",
                ]}
              />
            </Reveal>
            <Reveal delay={0.1}>
              <RoleCard
                icon={HandHeart}
                role="Replier"
                title="Offer a perspective, not a prescription."
                points={[
                  "Pick the topics where your experience could help.",
                  "Reply to questions matched to you — at your own pace.",
                  "Earn the Qualified badge through community feedback.",
                ]}
              />
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-16 sm:px-6 sm:py-20">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">How it works</p>
            <h2 id="how-title" className="mt-3 font-display text-4xl italic leading-tight tracking-tight sm:text-5xl">
              Four gentle steps.
            </h2>
          </Reveal>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 0.08}>
                <GlassPanel className="flex h-full flex-col">
                  <div className="flex items-center justify-between">
                    <span className="glass-pebble flex size-11 items-center justify-center rounded-full text-accent">
                      <step.icon aria-hidden className="size-5" />
                    </span>
                    <span aria-hidden className="font-display text-4xl italic text-white/20">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-tight text-ink">
                    <span className="sr-only">Step {i + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
                </GlassPanel>
              </Reveal>
            ))}
          </ol>
          <Reveal className="mt-8">
            <GlassPanel variant="subtle" className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Who you’d like to hear from</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {Object.values(preferences).map((label) => (
                    <li key={label}>
                      <Tag size="sm" icon={<UserRound aria-hidden />}>
                        {label}
                      </Tag>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">How people say thanks</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {feedbackTags.map((label) => (
                    <li key={label}>
                      <Tag size="sm" icon={<Heart aria-hidden />}>
                        {label}
                      </Tag>
                    </li>
                  ))}
                </ul>
              </div>
            </GlassPanel>
          </Reveal>
        </section>

        {/* Domains */}
        <section id="domains" aria-labelledby="domains-title" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-16 sm:px-6 sm:py-20">
          <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Eight topics</p>
              <h2 id="domains-title" className="mt-3 font-display text-4xl italic leading-tight tracking-tight sm:text-5xl">
                Whatever it’s about, someone’s been there.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
              Questions are grouped into topics so they reach people who chose to help with exactly that.
            </p>
          </Reveal>
          <ul className="mt-10 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(domains) as Domain[]).map((key, i) => {
              const { icon: Icon, blurb } = domainDetails[key];
              return (
                <Reveal as="li" key={key} delay={(i % 4) * 0.06}>
                  <GlassPanel interactive padding="sm" className="flex h-full flex-col gap-3 p-5">
                    <span className="flex size-10 items-center justify-center rounded-2xl bg-[rgb(var(--accent-rgb)/0.14)] text-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <h3 className="text-[0.9375rem] font-semibold leading-snug text-ink">{domains[key]}</h3>
                    <p className="text-[0.8125rem] leading-relaxed text-ink-muted">{blurb}</p>
                  </GlassPanel>
                </Reveal>
              );
            })}
          </ul>
        </section>

        {/* Safety */}
        <section id="safety" aria-labelledby="safety-title" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Safety &amp; privacy</p>
              <h2 id="safety-title" className="mt-3 font-display text-4xl italic leading-tight tracking-tight sm:text-5xl">
                Anonymous doesn’t mean unprotected.
              </h2>
              <p className="mt-4 max-w-lg text-[0.9375rem] leading-relaxed text-ink-muted">
                Replies on Unsaid are perspectives from peers — not professional, medical or legal advice. Everything else is built to keep you
                unidentifiable and looked after.
              </p>
              <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                {safety.map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="glass-pebble mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-accent">
                      <item.icon aria-hidden className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                      <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-muted">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.1}>
              <GlassPanel padding="lg" className="flex h-full flex-col">
                <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-ink">
                  <ShieldCheck aria-hidden className="size-4 text-mint" /> Live privacy check
                </div>
                <SafetyDemo />
              </GlassPanel>
            </Reveal>
          </div>
        </section>

        {/* Themes */}
        <section aria-labelledby="themes-title" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <GlassPanel padding="lg" className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Make it yours</p>
                <h2 id="themes-title" className="mt-3 font-display text-4xl italic leading-tight tracking-tight">
                  A space that feels calm to you.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  Drift among stars, sit with bees in a meadow, float through lilac petals or swim with koi. Pick one — it’s remembered on this
                  device.
                </p>
              </div>
              <ThemePicker columns={4} label="Choose a theme" />
            </GlassPanel>
          </Reveal>
        </section>

        {/* Final CTA */}
        <section aria-labelledby="cta-title" className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <Reveal>
            <span className="glass-pebble mx-auto flex size-14 items-center justify-center rounded-full text-accent">
              <MessagesSquare aria-hidden className="size-6" />
            </span>
            <h2 id="cta-title" className="mt-6 font-display text-5xl italic leading-[1.05] tracking-tight text-glow sm:text-6xl">
              Whatever it is, <span className="text-accent-gradient">you can say it here.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-ink-muted">
              It takes a minute to join. No real name, no photo — just a username and a little courage.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink href="/signup" size="lg" trailingIcon={<ArrowRight aria-hidden />}>
                Create your anonymous account
              </ButtonLink>
              <ButtonLink href="/guidelines" size="lg" variant="ghost" leadingIcon={<HeartHandshake aria-hidden />}>
                Read the guidelines
              </ButtonLink>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function RoleCard({ icon: Icon, role, title, points }: { icon: LucideIcon; role: string; title: string; points: string[] }) {
  return (
    <GlassPanel padding="lg" className="relative h-full overflow-hidden">
      <div aria-hidden className="absolute -right-16 -top-16 size-48 rounded-full bg-[radial-gradient(closest-side,rgb(var(--accent-rgb)/0.28),transparent)]" />
      <div className="flex items-center gap-3">
        <span className="pebble-accent flex size-12 items-center justify-center rounded-full">
          <Icon aria-hidden className="size-5" />
        </span>
        <span className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-muted">{role}</span>
      </div>
      <h3 className="mt-6 font-display text-3xl italic leading-tight text-ink">{title}</h3>
      <ul className="mt-5 flex flex-col gap-3">
        {points.map((point) => (
          <li key={point} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink-muted">
            <BadgeCheck aria-hidden className="mt-0.5 size-[1.125rem] shrink-0 text-accent" />
            {point}
          </li>
        ))}
      </ul>
    </GlassPanel>
  );
}
