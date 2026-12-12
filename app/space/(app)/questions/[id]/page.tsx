import { EyeOff, Hourglass, Lock, MessageCircleHeart, PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { DomainTag } from "@/components/space/domain-meta";
import { PerspectiveCard } from "@/components/space/perspective-card";
import { QuestionActions } from "@/components/space/question-actions";
import { RelativeTime } from "@/components/space/relative-time";
import { ReplyComposer } from "@/components/space/reply-composer";
import { domains, preferences } from "@/lib/content";
import type { Tables } from "@/lib/database.types";
import { plural } from "@/lib/format";
import { first, type Params, type SearchParams } from "@/lib/search-params";
import { requireMember } from "@/lib/session";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = { title: "Question" };

type View = Pick<Tables<"browse_questions">, "id" | "domain" | "body" | "hoped_for" | "preference" | "is_anonymous" | "author_username" | "created_at" | "answer_count" | "is_mine" | "has_replied" | "can_reply"> & {
  status: Tables<"questions">["status"];
};

export default async function QuestionPage({ params, searchParams }: { params: Params<{ id: string }>; searchParams: SearchParams }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { db, profile } = await requireMember(`/space/questions/${id}`);
  const posted = first((await searchParams).posted) === "1";

  // Open questions come from the browse view (anyone signed in). Hidden or removed ones exist only for their author.
  const { data: browsed } = await db.from("browse_questions").select("*").eq("id", id).maybeSingle();
  let view: View | null = browsed ? { ...browsed, status: "open" } : null;
  if (!view) {
    const { data: own } = await db.from("questions").select("*").eq("id", id).maybeSingle();
    if (!own) notFound();
    view = {
      id: own.id,
      domain: own.domain,
      body: own.body,
      hoped_for: own.hoped_for,
      preference: own.preference,
      is_anonymous: own.is_anonymous,
      author_username: own.is_anonymous ? null : profile.username,
      created_at: own.created_at,
      answer_count: 0,
      is_mine: true,
      has_replied: false,
      can_reply: false,
      status: own.status,
    };
  }

  const open = view.status === "open";
  const [perspectives, attempt] = await Promise.all([
    open ? db.from("question_perspectives").select("*").eq("question_id", id).order("created_at", { ascending: true }) : Promise.resolve({ data: [], error: null }),
    // Only needed to explain why someone can't reply.
    open && !view.is_mine && !view.can_reply && !view.has_replied
      ? db.from("assessment_attempts").select("status, reviewer_note").eq("domain", view.domain).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (perspectives.error) throw new Error("Could not load perspectives");
  const replies = perspectives.data ?? [];
  const mine = replies.filter((reply) => reply.is_mine);
  const others = replies.filter((reply) => !reply.is_mine);
  // The person's own reply comes first so they can find (and delete) it quickly.
  const ordered = [...mine, ...others];

  return (
    <>
      <PageHeader
        title={view.is_mine ? "Your question" : "A question"}
        back={view.is_mine ? { href: "/space/questions", label: "Your questions" } : { href: "/space", label: "Browse" }}
      />

      {posted && view.is_mine && (
        <Callout tone="success" role="status" icon={<PartyPopper aria-hidden />} title="Your question is live" className="mb-6">
          You’ll get a notification in your inbox when someone shares a perspective. Replies may take a little while — be gentle with yourself in the meantime.
        </Callout>
      )}

      {view.status === "hidden" && (
        <Callout tone="warning" icon={<Hourglass aria-hidden />} title="Hidden while a moderator reviews it" className="mb-6">
          Other people reported this question, so it’s hidden from the feed for now. If it follows the guidelines it will be restored.
        </Callout>
      )}
      {view.status === "removed" && (
        <Callout tone="danger" title="Removed by a moderator" className="mb-6">
          This question didn’t follow the community guidelines, so it was taken down. You can delete it, or read the{" "}
          <Link href="/guidelines" className="font-semibold underline underline-offset-4">
            guidelines
          </Link>
          .
        </Callout>
      )}

      <GlassPanel as="article" padding="lg" aria-label="Question" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <DomainTag domain={view.domain} size="md" />
          {view.preference !== "any" && (
            <Badge tone="info" title="Who the asker would like to hear from">
              {preferences[view.preference]}
            </Badge>
          )}
          <RelativeTime iso={view.created_at} className="ml-auto text-xs text-ink-subtle" />
        </div>

        <div className="flex items-center gap-2.5 text-sm text-ink-muted">
          {view.author_username ? (
            <>
              <Avatar username={view.author_username} size="sm" decorative />
              <span>
                Asked by <span className="font-semibold text-ink">{view.is_mine ? "you" : view.author_username}</span>
              </span>
            </>
          ) : (
            <>
              <EyeOff aria-hidden className="size-4" />
              <span>{view.is_mine ? "Posted anonymously — only you know this is yours" : "Asked anonymously"}</span>
            </>
          )}
        </div>

        <p className="whitespace-pre-line text-[1.125rem] leading-relaxed text-ink">{view.body}</p>

        {view.hoped_for && (
          <div className="glass-subtle rounded-pebble p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">Hoping for</p>
            <p className="mt-1 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">{view.hoped_for}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
          <span className="text-sm text-ink-muted">{open ? (view.answer_count === 0 ? "No perspectives yet" : plural(view.answer_count, "perspective")) : "Not visible to others"}</span>
          <div className="ml-auto">
            <QuestionActions id={view.id} isMine={view.is_mine} canReport={open} />
          </div>
        </div>
      </GlassPanel>

      {open && (
        <section aria-labelledby="perspectives-heading" className="mt-10">
          <h2 id="perspectives-heading" className="mb-4 font-display text-3xl italic text-ink">
            Perspectives
          </h2>
          {ordered.length === 0 ? (
            <GlassPanel>
              <EmptyState
                icon={<MessageCircleHeart />}
                title={view.is_mine ? "No perspectives yet" : "Be the first to respond"}
                description={
                  view.is_mine
                    ? "Replies usually arrive within a day or so. We’ll tell you the moment one does."
                    : "Nobody has shared a perspective yet. If you’ve got something kind and honest to offer, it could mean a lot."
                }
              />
            </GlassPanel>
          ) : (
            <ul className="flex flex-col gap-4">
              {ordered.map((reply) => (
                <li key={reply.id}>
                  <PerspectiveCard perspective={reply} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {open && !view.is_mine && (
        <div className="mt-10">
          {view.can_reply ? (
            <ReplyComposer questionId={view.id} />
          ) : view.has_replied ? (
            <Callout tone="success" role="status">
              You’ve shared a perspective on this question. Thank you for showing up.
            </Callout>
          ) : (
            <ReplyGate domain={view.domain} attempt={attempt.data} trusted={view.preference === "trusted"} />
          )}
        </div>
      )}
    </>
  );
}

function ReplyGate({ domain, attempt, trusted }: { domain: keyof typeof domains; attempt: Pick<Tables<"assessment_attempts">, "status" | "reviewer_note"> | null; trusted: boolean }) {
  const href = `/space/assessments/${domain}`;
  if (!attempt) {
    return (
      <GlassPanel>
        <EmptyState
          icon={<Lock />}
          title="Want to share a perspective?"
          description={`Replying is open to people who’ve completed a short reflection in ${domains[domain]} — five prompts, a few minutes, reviewed by a person.`}
          action={<ButtonLink href={href}>Become a replier in {domains[domain]}</ButtonLink>}
        />
      </GlassPanel>
    );
  }
  if (attempt.status === "not_qualified") {
    return (
      <Callout
        tone="warning"
        title={`Your ${domains[domain]} assessment wasn’t approved`}
        action={
          <ButtonLink href={href} size="sm" variant="secondary">
            Retake it
          </ButtonLink>
        }
      >
        {attempt.reviewer_note ? <>The reviewer wrote: “{attempt.reviewer_note}”</> : "Retake it to reopen replies in this topic."}
      </Callout>
    );
  }
  return (
    <Callout tone="info" icon={<Lock aria-hidden />} title={trusted ? "This asker wants strong community feedback" : "You can’t reply to this one"}>
      {trusted
        ? "They asked to hear from repliers who are qualified in this topic or have received a few helpful marks. Keep sharing elsewhere and you’ll get there."
        : "You’ve already replied, or this question isn’t open to you right now."}
    </Callout>
  );
}
