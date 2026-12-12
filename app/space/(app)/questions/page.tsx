import { EyeOff, MessageCircle, PenLine, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { DomainTag } from "@/components/space/domain-meta";
import { Pagination } from "@/components/space/pagination";
import { RelativeTime } from "@/components/space/relative-time";
import { plural } from "@/lib/format";
import { pageNumber, PAGE_SIZE, type SearchParams } from "@/lib/search-params";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Your questions" };

const statusBadge = {
  open: null,
  hidden: <Badge tone="warning" title="Reported by others; a moderator is reviewing it">In review</Badge>,
  removed: <Badge tone="danger">Removed</Badge>,
} as const;

export default async function MyQuestionsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireMember("/space/questions");
  const page = pageNumber((await searchParams).page);
  const from = (page - 1) * PAGE_SIZE;

  const { data, error } = await db.from("questions").select("*").order("created_at", { ascending: false }).range(from, from + PAGE_SIZE);
  if (error) throw new Error("Could not load your questions");
  const rows = data ?? [];
  const questions = rows.slice(0, PAGE_SIZE);

  // Reply counts come from the browse view (it only lists open questions, which is where replies can exist).
  const counts = new Map<string, number>();
  if (questions.length) {
    const { data: counted } = await db.from("browse_questions").select("id, answer_count").in("id", questions.map((q) => q.id));
    for (const row of counted ?? []) counts.set(row.id, row.answer_count);
  }

  return (
    <>
      <PageHeader
        title="Your questions"
        description="Everything you’ve asked. Open one to read the perspectives and say what helped."
        actions={
          <ButtonLink href="/space/ask" leadingIcon={<PenLine aria-hidden />}>
            Ask something
          </ButtonLink>
        }
      />
      {questions.length === 0 ? (
        <GlassPanel>
          <EmptyState
            icon={<PenLine />}
            title="You haven’t asked anything yet"
            description="Whatever it is — big, small, half-formed — someone out there has probably been through it."
            action={<ButtonLink href="/space/ask">Ask your first question</ButtonLink>}
          />
        </GlassPanel>
      ) : (
        <>
          <ul className="flex flex-col gap-4" aria-label="Your questions">
            {questions.map((question) => (
              <li key={question.id}>
                <GlassPanel as="article" interactive className="relative flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <DomainTag domain={question.domain} />
                    {statusBadge[question.status]}
                    <Badge tone="neutral" icon={question.is_anonymous ? <EyeOff aria-hidden /> : <UserRound aria-hidden />}>
                      {question.is_anonymous ? "Anonymous" : "Shows username"}
                    </Badge>
                    <RelativeTime iso={question.created_at} className="ml-auto text-xs text-ink-subtle" />
                  </div>
                  <Link href={`/space/questions/${question.id}`} className="after:absolute after:inset-0 after:rounded-glass focus-visible:outline-offset-4">
                    <span className="line-clamp-3 whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink">{question.body}</span>
                  </Link>
                  <p className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
                    <MessageCircle aria-hidden className="size-4" />
                    {question.status !== "open" ? "Hidden from the feed" : (counts.get(question.id) ?? 0) === 0 ? "No perspectives yet" : plural(counts.get(question.id) ?? 0, "perspective")}
                  </p>
                </GlassPanel>
              </li>
            ))}
          </ul>
          <Pagination basePath="/space/questions" page={page} hasMore={rows.length > PAGE_SIZE} />
        </>
      )}
    </>
  );
}
