import { Bell } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { NotificationList, type NotificationView } from "@/components/space/notification-list";
import { domains } from "@/lib/content";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Inbox" };

const snippet = (text: string, length = 140) => (text.length > length ? `${text.slice(0, length).trimEnd()}…` : text);

export default async function InboxPage() {
  const { db } = await requireMember("/space/inbox");
  const { data, error } = await db.from("notifications").select("*").order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error("Could not load notifications");
  const rows = data ?? [];

  // Notifications only carry ids, so fetch the little context each kind needs. All of it is the viewer's own content.
  const questionIds = [...new Set(rows.map((row) => row.question_id).filter((id): id is string => !!id))];
  const perspectiveIds = [...new Set(rows.map((row) => row.perspective_id).filter((id): id is string => !!id))];
  const attemptIds = [...new Set(rows.map((row) => row.attempt_id).filter((id): id is string => !!id))];
  const [questions, perspectives, attempts] = await Promise.all([
    questionIds.length ? db.from("questions").select("id, body").in("id", questionIds) : Promise.resolve({ data: [] }),
    perspectiveIds.length ? db.from("perspectives").select("id, body, question_id").in("id", perspectiveIds) : Promise.resolve({ data: [] }),
    attemptIds.length ? db.from("assessment_attempts").select("id, domain, status, reviewer_note").in("id", attemptIds) : Promise.resolve({ data: [] }),
  ]);
  const questionById = new Map((questions.data ?? []).map((row) => [row.id, row]));
  const perspectiveById = new Map((perspectives.data ?? []).map((row) => [row.id, row]));
  const attemptById = new Map((attempts.data ?? []).map((row) => [row.id, row]));

  const items: NotificationView[] = rows.map((row) => {
    const base = { id: row.id, kind: row.kind, created_at: row.created_at, read: row.read_at !== null };
    switch (row.kind) {
      case "new_perspective": {
        const question = row.question_id ? questionById.get(row.question_id) : undefined;
        return { ...base, title: "Someone shared a perspective on your question", detail: question ? `“${snippet(question.body)}”` : undefined, href: row.question_id ? `/space/questions/${row.question_id}` : "/space/questions" };
      }
      case "feedback_received": {
        const perspective = row.perspective_id ? perspectiveById.get(row.perspective_id) : undefined;
        return { ...base, title: "Someone found your perspective helpful", detail: perspective ? `“${snippet(perspective.body)}”` : undefined, href: perspective ? `/space/questions/${perspective.question_id}` : "/space/profile" };
      }
      case "assessment_reviewed": {
        const attempt = row.attempt_id ? attemptById.get(row.attempt_id) : undefined;
        const topic = attempt ? domains[attempt.domain] : "your";
        return {
          ...base,
          title: attempt?.status === "qualified" ? `You’re qualified in ${topic}` : `Your ${topic} assessment was reviewed`,
          detail: attempt?.reviewer_note ? `Reviewer’s note: “${snippet(attempt.reviewer_note)}”` : attempt?.status === "not_qualified" ? "It wasn’t approved this time — you can retake it any time." : undefined,
          href: attempt ? `/space/assessments/${attempt.domain}` : "/space/assessments",
        };
      }
      case "content_removed": {
        const question = row.question_id ? questionById.get(row.question_id) : undefined;
        const perspective = row.perspective_id ? perspectiveById.get(row.perspective_id) : undefined;
        const what = question ? "question" : "perspective";
        const text = question?.body ?? perspective?.body;
        return { ...base, title: `A moderator removed your ${what}`, detail: text ? `“${snippet(text)}” — it didn’t follow the community guidelines.` : "It didn’t follow the community guidelines.", href: "/guidelines" };
      }
    }
  });

  return (
    <>
      <PageHeader title="Inbox" description="Replies to your questions, kind words on your perspectives, and updates on your assessments." />
      {items.length === 0 ? (
        <GlassPanel>
          <EmptyState
            icon={<Bell />}
            title="Nothing here yet"
            description="When someone replies to a question, or marks one of your perspectives helpful, you’ll see it here."
            action={<ButtonLink href="/space" variant="secondary">Browse questions</ButtonLink>}
          />
        </GlassPanel>
      ) : (
        <NotificationList items={items} />
      )}
    </>
  );
}
