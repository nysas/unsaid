import { EyeOff, Flag, HandHeart, HeartHandshake, Lightbulb, MessageCircleHeart, Scale, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Tag } from "@/components/chip";
import { GlassPanel } from "@/components/glass-panel";
import { NavBar } from "@/components/nav-bar";
import { CrisisSupport } from "@/components/safety";
import { SiteFooter } from "@/components/site-footer";
import { reportReasons } from "@/lib/content";

export const metadata: Metadata = {
  title: "Community guidelines",
  description: "How we look after each other on Unsaid: perspectives not prescriptions, kindness, anonymity, reporting and crisis support.",
};

type Section = { id: string; icon: LucideIcon; title: string; body: ReactNode };

const sections: Section[] = [
  {
    id: "perspectives",
    icon: Lightbulb,
    title: "Share perspectives, not expert advice",
    body: (
      <>
        <p>
          Unsaid is peer support. Replies are personal perspectives — what you lived through, what helped you, what you’d consider — not
          professional, medical, legal or financial advice.
        </p>
        <ul>
          <li>Speak from your own experience: “When this happened to me…” rather than “You should…”.</li>
          <li>Don’t diagnose, prescribe medication or tell anyone to stop treatment.</li>
          <li>If a question needs a professional, it’s kind to say so — and still share what you can.</li>
        </ul>
      </>
    ),
  },
  {
    id: "kindness",
    icon: HandHeart,
    title: "Lead with kindness",
    body: (
      <>
        <p>Every question took courage. Reply the way you’d want someone to reply to you on your hardest day.</p>
        <ul>
          <li>No judgement, mockery, insults or pile-ons. Disagree with ideas gently, never with people.</li>
          <li>No harassment, hate, threats or sexual content. No recruiting, selling or self-promotion.</li>
          <li>Respect the asker’s choices. Offer options; don’t pressure.</li>
        </ul>
      </>
    ),
  },
  {
    id: "anonymity",
    icon: EyeOff,
    title: "Keep everyone anonymous — including you",
    body: (
      <>
        <p>Anonymity is what makes honesty possible here. Protect it for yourself and others.</p>
        <ul>
          <li>Don’t share names, emails, phone numbers, @handles, social links, addresses, schools or workplaces.</li>
          <li>Don’t try to work out who someone is, or move conversations off Unsaid.</li>
          <li>Change small details in your stories if they could identify you or someone you know.</li>
        </ul>
        <p>We automatically flag drafts that look like they contain contact details, so you can remove them before posting.</p>
      </>
    ),
  },
  {
    id: "feedback",
    icon: MessageCircleHeart,
    title: "Give honest, gentle feedback",
    body: (
      <>
        <p>
          Ratings and feedback tags help the most caring repliers earn the <strong>Qualified</strong> badge. Rate based on how a reply helped you
          — not on whether it said what you wanted to hear.
        </p>
      </>
    ),
  },
  {
    id: "reporting",
    icon: Flag,
    title: "Report what doesn’t belong",
    body: (
      <>
        <p>If something breaks these guidelines, report it — reports are private and reviewed by our team. You can report for:</p>
        <ul className="!list-none !pl-0 flex flex-wrap gap-2">
          {reportReasons.map((reason) => (
            <li key={reason} className="!m-0">
              <Tag size="sm">{reason}</Tag>
            </li>
          ))}
        </ul>
        <p>Content that breaks these guidelines may be removed, and accounts that repeatedly do so may be suspended.</p>
      </>
    ),
  },
  {
    id: "fairness",
    icon: Scale,
    title: "Play fair",
    body: (
      <ul>
        <li>One account per person. Don’t create accounts to rate yourself or evade a suspension.</li>
        <li>Don’t post AI-generated replies as your own lived experience.</li>
        <li>You must be old enough to use online services where you live.</li>
      </ul>
    ),
  },
];

export default function GuidelinesPage() {
  return (
    <>
      <NavBar />
      <main id="main" className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Community guidelines</p>
          <h1 className="mt-3 font-display text-5xl italic leading-[1.02] tracking-tight text-glow sm:text-6xl">
            How we look after each other.
          </h1>
          <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-muted">
            Unsaid works because people show up honestly and kindly, without needing to know who anyone is. These guidelines keep it that way.
          </p>
        </header>

        <div className="mt-12 grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
          <nav aria-label="On this page" className="hidden lg:block">
            <GlassPanel padding="sm" className="sticky top-28 p-3">
              <ul className="flex flex-col gap-0.5 text-sm">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className="block rounded-xl px-3 py-2 text-ink-muted transition hover:bg-white/8 hover:text-ink">
                      {section.title}
                    </a>
                  </li>
                ))}
                <li>
                  <a href="#crisis" className="block rounded-xl px-3 py-2 font-semibold text-accent transition hover:bg-white/8">
                    If you’re in crisis
                  </a>
                </li>
              </ul>
            </GlassPanel>
          </nav>

          <div className="flex min-w-0 flex-col gap-5">
            <section id="crisis" aria-labelledby="crisis-title" className="scroll-mt-28">
              <h2 id="crisis-title" className="sr-only">
                If you’re in crisis
              </h2>
              <CrisisSupport show />
            </section>

            {sections.map(({ id, icon: Icon, title, body }, i) => (
              <GlassPanel key={id} as="section" id={id} aria-labelledby={`${id}-title`} padding="lg" className="scroll-mt-28">
                <div className="flex items-start gap-4">
                  <span className="glass-pebble flex size-11 shrink-0 items-center justify-center rounded-full text-accent">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">Guideline {i + 1}</p>
                    <h2 id={`${id}-title`} className="mt-1 text-xl font-semibold tracking-tight text-ink">
                      {title}
                    </h2>
                    <div className="mt-3 flex flex-col gap-3 text-[0.9375rem] leading-relaxed text-ink-muted [&_li]:pl-1 [&_strong]:text-ink [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5 [&_ul]:marker:text-accent">
                      {body}
                    </div>
                  </div>
                </div>
              </GlassPanel>
            ))}

            <GlassPanel variant="subtle" padding="lg" className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <HeartHandshake aria-hidden className="size-6 shrink-0 text-accent" />
                <p className="text-[0.9375rem] text-ink-muted">
                  Ready to be part of it? <span className="text-ink">Kindness is the only requirement.</span>
                </p>
              </div>
              <ButtonLink href="/signup">Join anonymously</ButtonLink>
            </GlassPanel>
            <p className="text-sm text-ink-subtle">
              Questions about these guidelines? Read <Link href="/#safety" className="text-accent underline-offset-4 hover:underline">how we keep Unsaid safe</Link>.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
