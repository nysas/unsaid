import { BadgeCheck, Hourglass } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { AssessmentRunner } from "@/components/space/assessment-runner";
import { isDomain } from "@/components/space/domain-meta";
import { domains } from "@/lib/content";
import type { Params } from "@/lib/search-params";
import { requireMember } from "@/lib/session";

export async function generateMetadata({ params }: { params: Params<{ domain: string }> }): Promise<Metadata> {
  const { domain } = await params;
  return { title: isDomain(domain) ? `${domains[domain]} assessment` : "Assessment" };
}

export default async function AssessmentPage({ params }: { params: Params<{ domain: string }> }) {
  const { domain } = await params;
  if (!isDomain(domain)) notFound();
  const { db } = await requireMember(`/space/assessments/${domain}`);

  const [prompts, attempt] = await Promise.all([
    db.from("assessment_questions").select("id, position, prompt").eq("domain", domain).order("position", { ascending: true }),
    db.from("assessment_attempts").select("status, reviewer_note").eq("domain", domain).maybeSingle(),
  ]);
  if (prompts.error || attempt.error) throw new Error("Could not load the assessment");
  const questions = prompts.data ?? [];
  const back = { href: "/space/assessments", label: "All topics" };

  // Pending or qualified attempts can't be resubmitted (ALREADY_ASSESSED), so show where things stand instead.
  if (attempt.data?.status === "pending" || attempt.data?.status === "qualified") {
    const qualified = attempt.data.status === "qualified";
    return (
      <>
        <PageHeader title={domains[domain]} back={back} />
        <GlassPanel padding="lg" className="flex flex-col items-center text-center">
          <span className="pebble-accent flex size-16 items-center justify-center rounded-full" aria-hidden>
            {qualified ? <BadgeCheck className="size-8" /> : <Hourglass className="size-8" />}
          </span>
          <h2 className="mt-5 font-display text-3xl italic text-ink">{qualified ? "You’re qualified." : "Thank you — we’re reading it."}</h2>
          <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-ink-muted">
            {qualified
              ? `A reviewer approved your ${domains[domain]} reflections. A Qualified badge now appears next to your replies in this topic.`
              : "A person reviews every assessment, usually within a day or two. You’ll get a notification either way — and you can reply in this topic in the meantime."}
          </p>
          {attempt.data.reviewer_note && (
            <Callout tone="accent" icon={null} title="Reviewer’s note" className="mt-5 w-full text-left">
              {attempt.data.reviewer_note}
            </Callout>
          )}
          <ButtonLink href="/space/help" className="mt-6">
            Find questions to answer
          </ButtonLink>
        </GlassPanel>
      </>
    );
  }

  if (questions.length !== 5) {
    throw new Error("Assessment prompts are not available");
  }

  const retake = attempt.data?.status === "not_qualified";
  return (
    <>
      <PageHeader
        title={domains[domain]}
        eyebrow={retake ? "Retake" : "Assessment"}
        description="Five prompts. Answer as yourself, in your own words — a few sentences each is plenty."
        back={back}
      />
      {retake && (
        <Callout tone="warning" title="Your last attempt wasn’t approved" className="mb-6">
          {attempt.data?.reviewer_note ? <>The reviewer wrote: “{attempt.data.reviewer_note}”. Retaking replaces your earlier answers.</> : "Retaking replaces your earlier answers."}
        </Callout>
      )}
      <AssessmentRunner domain={domain} prompts={questions.map((question) => question.prompt)} />
    </>
  );
}
