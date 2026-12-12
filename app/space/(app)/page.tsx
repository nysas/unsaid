import { HandHeart, PenLine, Telescope } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { DomainFilter } from "@/components/space/domain-filter";
import { isDomain } from "@/components/space/domain-meta";
import { Pagination } from "@/components/space/pagination";
import { QuestionCard } from "@/components/space/question-card";
import { domains } from "@/lib/content";
import { first, pageNumber, PAGE_SIZE, type SearchParams } from "@/lib/search-params";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Browse questions" };

export default async function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { db, profile } = await requireMember("/space");
  const domain = isDomain(first(params.domain)) ? (first(params.domain) as keyof typeof domains) : undefined;
  const page = pageNumber(params.page);
  const from = (page - 1) * PAGE_SIZE;

  let query = db.from("browse_questions").select("*").eq("is_mine", false);
  if (domain) query = query.eq("domain", domain);
  // One extra row tells us whether there is a next page without a second count query.
  const [feed, attempts] = await Promise.all([
    query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + PAGE_SIZE),
    db.from("assessment_attempts").select("domain"),
  ]);
  if (feed.error) throw new Error("Could not load questions");
  const rows = feed.data ?? [];
  const questions = rows.slice(0, PAGE_SIZE);
  const showReplierNudge = (attempts.data ?? []).length === 0 && page === 1 && !domain;

  return (
    <>
      <PageHeader
        eyebrow={`Welcome, ${profile.username}`}
        title="What people are carrying."
        description="Open questions from the community. Read, and if you’ve got a perspective that might help, share it."
        actions={
          <ButtonLink href="/space/ask" leadingIcon={<PenLine aria-hidden />}>
            Ask something
          </ButtonLink>
        }
      />

      {showReplierNudge && (
        <GlassPanel padding="md" className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="glass-pebble flex size-12 shrink-0 items-center justify-center rounded-full text-accent" aria-hidden>
            <HandHeart className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-ink">Want to help others?</h2>
            <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
              Answer a few short reflection prompts in a topic you know, and you can start sharing perspectives.
            </p>
          </div>
          <ButtonLink href="/space/assessments" variant="secondary">
            Become a replier
          </ButtonLink>
        </GlassPanel>
      )}

      <div className="mb-6">
        <DomainFilter basePath="/space" active={domain} />
      </div>

      {questions.length === 0 ? (
        <GlassPanel>
          <EmptyState
            icon={<Telescope />}
            title={domain ? `Nothing in ${domains[domain]} yet` : "It’s quiet right now"}
            description={
              domain
                ? "No one has asked in this topic recently. Try another topic, or be the first to ask."
                : "No open questions from others at the moment. If something’s on your mind, this is a gentle place to say it."
            }
            action={
              <ButtonLink href={domain ? `/space/ask?domain=${domain}` : "/space/ask"} leadingIcon={<PenLine aria-hidden />}>
                Ask a question
              </ButtonLink>
            }
          />
        </GlassPanel>
      ) : (
        <>
          <ul className="flex flex-col gap-4" aria-label="Open questions">
            {questions.map((question) => (
              <li key={question.id}>
                <QuestionCard question={question} />
              </li>
            ))}
          </ul>
          <Pagination basePath="/space" params={{ domain }} page={page} hasMore={rows.length > PAGE_SIZE} />
        </>
      )}

      {questions.length === 0 && page > 1 && (
        <Callout tone="info" className="mt-4">
          That page is empty. <ButtonLink href="/space" variant="ghost" size="sm">Back to the first page</ButtonLink>
        </Callout>
      )}
    </>
  );
}
