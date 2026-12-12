"use client";

import { useRouter } from "next/navigation";
import { DeleteButton } from "@/components/space/delete-button";
import { ReportButton } from "@/components/space/report-dialog";
import { deleteQuestion } from "@/lib/actions/questions";

/** Owner gets Delete (with a warning about replies); everyone else gets Report. */
export function QuestionActions({ id, isMine, canReport }: { id: string; isMine: boolean; canReport: boolean }) {
  const router = useRouter();
  if (isMine) {
    return (
      <DeleteButton
        label="Delete question"
        title="Delete this question?"
        description="This permanently removes your question and every perspective, rating and note on it — including other people’s replies. It can’t be undone."
        confirmLabel="Delete question"
        action={() => deleteQuestion(id)}
        onDeleted={() => router.push("/space/questions")}
      />
    );
  }
  return canReport ? <ReportButton kind="question" id={id} /> : null;
}
