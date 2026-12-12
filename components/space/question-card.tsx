import { ArrowRight, EyeOff, MessageCircle } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { cn } from "@/components/cn";
import { GlassPanel } from "@/components/glass-panel";
import { DomainTag } from "@/components/space/domain-meta";
import { RelativeTime } from "@/components/space/relative-time";
import { preferences } from "@/lib/content";
import { plural } from "@/lib/format";
import type { Tables } from "@/lib/database.types";

export type BrowseQuestion = Tables<"browse_questions">;

/** One question in a feed. The whole card is a link to the question; the asker's name links to their profile. */
export function QuestionCard({ question, label }: { question: BrowseQuestion; label?: string }) {
  const href = `/space/questions/${question.id}`;
  return (
    <GlassPanel as="article" interactive padding="md" className="relative flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <DomainTag domain={question.domain} />
        {question.preference !== "any" && (
          <Badge tone="info" title="What the asker asked for">
            {preferences[question.preference]}
          </Badge>
        )}
        {label && <Badge tone="accent">{label}</Badge>}
        <RelativeTime iso={question.created_at} className="ml-auto text-xs text-ink-subtle" />
      </div>

      <Link
        href={href}
        className="text-[1.0625rem] leading-relaxed text-ink after:absolute after:inset-0 after:rounded-glass focus-visible:outline-offset-4"
      >
        <span className="line-clamp-4 whitespace-pre-line">{question.body}</span>
      </Link>
      {question.hoped_for && (
        <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">
          <span className="font-semibold text-ink">Hoping for · </span>
          {question.hoped_for}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-muted">
        <span className="inline-flex items-center gap-2">
          {question.author_username ? (
            <>
              <Avatar username={question.author_username} size="xs" decorative />
              <Link href={`/u/${question.author_username}`} className="relative z-10 font-semibold text-ink hover:underline">
                {question.author_username}
              </Link>
            </>
          ) : (
            <>
              <EyeOff aria-hidden className="size-4" />
              Anonymous
            </>
          )}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageCircle aria-hidden className="size-4" />
          {question.answer_count === 0 ? "No perspectives yet" : plural(question.answer_count, "perspective")}
        </span>
        <span className={cn("ml-auto inline-flex items-center gap-1 font-semibold", question.can_reply ? "text-accent" : "text-ink-muted")}>
          {question.has_replied ? "You replied" : question.can_reply ? "Share a perspective" : "Read"}
          <ArrowRight aria-hidden className="size-4" />
        </span>
      </div>
    </GlassPanel>
  );
}
