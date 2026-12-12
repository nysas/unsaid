import { ArrowRight, BadgeCheck, CircleCheck, Hourglass, RotateCw } from "lucide-react";
import type { Metadata } from "next";
import { Badge, QualifiedBadge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { domainBlurbs, domainIcons, domainList } from "@/components/space/domain-meta";
import { RelativeTime } from "@/components/space/relative-time";
import { domains, type Domain } from "@/lib/content";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Become a replier" };

export default async function AssessmentsPage() {
  const { db } = await requireMember("/space/assessments");
  const { data, error } = await db.from("assessment_attempts").select("id, domain, status, reviewer_note, created_at, reviewed_at");
  if (error) throw new Error("Could not load your assessments");
  const attempts = new Map((data ?? []).map((attempt) => [attempt.domain, attempt]));
  const taken = attempts.size;

  return (
    <>
      <PageHeader
        title="Become a replier."
        description="Pick a topic you know from the inside. Answer five short reflection prompts; a person reads them and lets you know. There are no right answers — we’re listening for care and honesty."
      />

      <Callout tone="accent" icon={<BadgeCheck aria-hidden />} title="How it works" className="mb-6">
        You can start replying as soon as you submit — review adds a Qualified badge next to your name. If a review isn’t approved you can retake it
        with the reviewer’s note in hand.
      </Callout>

      <ul className="grid gap-4 sm:grid-cols-2" aria-label="Topics">
        {domainList.map((domain) => {
          const attempt = attempts.get(domain);
          return (
            <li key={domain}>
              <DomainCard domain={domain} attempt={attempt ?? null} />
            </li>
          );
        })}
      </ul>

      {taken === 0 && <p className="mt-6 text-center text-sm text-ink-subtle">Most people start with one topic. You can add more any time.</p>}
    </>
  );
}

type Attempt = { id: string; status: "pending" | "qualified" | "not_qualified"; reviewer_note: string | null; created_at: string; reviewed_at: string | null };

function DomainCard({ domain, attempt }: { domain: Domain; attempt: Attempt | null }) {
  const Icon = domainIcons[domain];
  const href = `/space/assessments/${domain}`;
  return (
    <GlassPanel as="article" className="flex h-full flex-col gap-4" padding="md">
      <header className="flex items-start gap-3">
        <span className="glass-pebble flex size-11 shrink-0 items-center justify-center rounded-full text-accent" aria-hidden>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold tracking-tight text-ink">{domains[domain]}</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">{domainBlurbs[domain]}</p>
        </div>
      </header>

      <div className="mt-auto flex flex-col gap-3">
        {!attempt && (
          <>
            <Badge>Not started</Badge>
            <ButtonLink href={href} trailingIcon={<ArrowRight aria-hidden />}>
              Start · 5 prompts
            </ButtonLink>
          </>
        )}
        {attempt?.status === "pending" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="warning" icon={<Hourglass aria-hidden />}>
                Awaiting review
              </Badge>
              <span className="text-xs text-ink-subtle">
                Sent <RelativeTime iso={attempt.created_at} />
              </span>
            </div>
            <p className="text-sm text-ink-muted">You can reply in this topic while it’s reviewed.</p>
            <ButtonLink href={href} variant="secondary">
              View status
            </ButtonLink>
          </>
        )}
        {attempt?.status === "qualified" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <QualifiedBadge />
              {attempt.reviewed_at && (
                <span className="text-xs text-ink-subtle">
                  <RelativeTime iso={attempt.reviewed_at} />
                </span>
              )}
            </div>
            {attempt.reviewer_note && <p className="text-sm text-ink-muted">“{attempt.reviewer_note}”</p>}
            <ButtonLink href="/space/help" variant="secondary" leadingIcon={<CircleCheck aria-hidden />}>
              Find questions to answer
            </ButtonLink>
          </>
        )}
        {attempt?.status === "not_qualified" && (
          <>
            <Badge tone="danger">Not approved</Badge>
            {attempt.reviewer_note ? (
              <Callout tone="warning" icon={null} title="Reviewer’s note">
                {attempt.reviewer_note}
              </Callout>
            ) : (
              <p className="text-sm text-ink-muted">The reviewer didn’t approve this one. You’re welcome to try again.</p>
            )}
            <ButtonLink href={href} leadingIcon={<RotateCw aria-hidden />}>
              Retake
            </ButtonLink>
          </>
        )}
      </div>
    </GlassPanel>
  );
}
