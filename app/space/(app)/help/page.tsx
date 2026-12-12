import { CheckCheck, HandHeart, Sparkles } from "lucide-react";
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

export const metadata: Metadata = { title: "Help someone" };

export default async function HelpPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { db } = await requireMember("/space/help");
  const { data: attempts, error: attemptError } = await db.from("assessment_attempts").select("domain, status, reviewer_note");
  if (attemptError) throw new Error("Could not load your assessments");

  const usable = (attempts ?? []).filter((attempt) => attempt.status !== "not_qualified");

  // Gate: nobody can reply without an assessment in the topic (the database enforces this too).
  if (usable.length === 0) {
    const retake = (attempts ?? []).filter((attempt) => attempt.status === "not_qualified");
    return (
      <>
        <PageHeader title="Be a perspective." description="Questions matched to the topics you’ve qualified in appear here, least-answered first." />
        <GlassPanel>
          <EmptyState
            icon={<HandHeart />}
            title="Become a replier"
            description={
              retake.length
                ? "Your earlier assessments weren’t approved. You can retake them any time — the reviewer’s note will help."
                : "Before you can reply, answer five short reflection prompts in a topic you know well. A person reads them, usually within a day or two."
            }
            action={<ButtonLink href="/space/assessments">{retake.length ? "See your assessments" : "Start an assessment"}</ButtonLink>}
          />
        </GlassPanel>
      </>
    );
  }

  const available = usable.map((attempt) => attempt.domain);
  const requested = first(params.domain);
  const domain = isDomain(requested) && available.includes(requested) ? requested : undefined;
  const page = pageNumber(params.page);
  const from = (page - 1) * PAGE_SIZE;

  let feed = db.rpc("help_feed");
  if (domain) feed = feed.eq("domain", domain);
  const { data, error } = await feed.range(from, from + PAGE_SIZE);
  if (error) throw new Error("Could not load the help feed");
  const rows = data ?? [];
  const questions = rows.slice(0, PAGE_SIZE);
  const pending = usable.filter((attempt) => attempt.status === "pending");

  return (
    <>
      <PageHeader
        title="Be a perspective."
        description="Questions in your topics that haven’t heard much yet — least-answered first. Choose one and share what’s true for you."
        actions={
          <ButtonLink href="/space/assessments" variant="secondary" leadingIcon={<Sparkles aria-hidden />}>
            Add a topic
          </ButtonLink>
        }
      />

      {pending.length > 0 && (
        <Callout tone="info" className="mb-6" title="Your assessment is being reviewed">
          You can already reply in {pending.map((attempt) => domains[attempt.domain]).join(", ")} while a reviewer takes a look.
        </Callout>
      )}

      <div className="mb-6">
        <DomainFilter basePath="/space/help" active={domain} available={available} />
      </div>

      {questions.length === 0 ? (
        <GlassPanel>
          <EmptyState
            icon={<CheckCheck />}
            title="You’re all caught up"
            description={
              page > 1
                ? "That page is empty."
                : "There are no unanswered questions in your topics right now. Check back soon, or add another topic to help in more places."
            }
            action={
              <ButtonLink href={page > 1 ? "/space/help" : "/space/assessments"} variant="secondary">
                {page > 1 ? "Back to the first page" : "Add another topic"}
              </ButtonLink>
            }
          />
        </GlassPanel>
      ) : (
        <>
          <ul className="flex flex-col gap-4" aria-label="Questions you can answer">
            {questions.map((question) => (
              <li key={question.id}>
                <QuestionCard question={question} label={question.answer_count === 0 ? "Be the first" : undefined} />
              </li>
            ))}
          </ul>
          <Pagination basePath="/space/help" params={{ domain }} page={page} hasMore={rows.length > PAGE_SIZE} />
        </>
      )}
    </>
  );
}
