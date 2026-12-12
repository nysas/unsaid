"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, SESSION_ENDED, type ActionResult } from "@/lib/action-types";
import { detectSafetyConcerns } from "@/components/safety-check";
import { feedbackTags, reportReasons } from "@/lib/content";
import { friendlyError } from "@/lib/errors";
import { getViewer } from "@/lib/session";
import { isUuid } from "@/lib/validation";

export type FeedbackInput = {
  perspectiveId: string;
  helpful: boolean;
  /** Asker only. */
  rating?: number | null;
  tags?: string[];
  thankYou?: string;
};

/** One mark per person per reply. Rating, tags and thank-you are accepted from the asker only (the database enforces it). */
export async function submitFeedback(input: FeedbackInput): Promise<ActionResult> {
  if (!isUuid(input.perspectiveId)) return fail("That reply can’t be found.");
  const thankYou = input.thankYou?.trim() ?? "";
  const tags = [...new Set(input.tags ?? [])];
  const rating = input.rating ?? null;
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) return fail("Choose between 1 and 5 stars.", "rating");
  if (tags.length > 4 || tags.some((tag) => !feedbackTags.includes(tag))) return fail("Pick up to four tags from the list.", "tags");
  if (thankYou.length > 500) return fail("A thank-you note can be at most 500 characters.", "thank_you");
  if (thankYou && detectSafetyConcerns(thankYou).contactInfo) return fail(friendlyError({ message: "PII_DETECTED" }), "thank_you");

  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.from("feedback").insert({
    perspective_id: input.perspectiveId,
    helpful: !!input.helpful,
    ...(rating !== null ? { rating } : {}),
    ...(tags.length ? { tags } : {}),
    ...(thankYou ? { thank_you: thankYou } : {}),
  });
  if (error) return fail(friendlyError(error, "feedback"), error.message?.includes("PII_DETECTED") ? "thank_you" : undefined);
  revalidatePath("/space", "layout");
  return ok(undefined, input.helpful ? "Marked helpful — the replier will be glad to know." : "Thanks for letting us know.");
}

export async function reportItem(input: { kind: "question" | "perspective"; id: string; reason: string }): Promise<ActionResult> {
  if (!isUuid(input.id)) return fail("That can’t be found.");
  if (!reportReasons.includes(input.reason)) return fail("Choose a reason for the report.", "reason");
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db
    .from("reports")
    .insert(input.kind === "question" ? { question_id: input.id, reason: input.reason } : { perspective_id: input.id, reason: input.reason });
  if (error) return fail(friendlyError(error, "report"));
  revalidatePath("/space", "layout");
  return ok(undefined, "Thank you — a moderator will take a look. Three reports hide a post until it’s reviewed.");
}
