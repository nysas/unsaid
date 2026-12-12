"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, SESSION_ENDED, type ActionResult } from "@/lib/action-types";
import { friendlyError } from "@/lib/errors";
import { getViewer, loadProfile } from "@/lib/session";
import { isUuid } from "@/lib/validation";

async function adminViewer() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const profile = await loadProfile();
  return profile.status === "ok" && profile.profile.is_admin ? viewer : null;
}

export async function moderateItem(itemType: "question" | "perspective", itemId: string, action: "restore" | "remove"): Promise<ActionResult> {
  if (!isUuid(itemId) || (itemType !== "question" && itemType !== "perspective") || (action !== "restore" && action !== "remove")) return fail("That isn’t a valid action.");
  const viewer = await adminViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.rpc("admin_moderate", { p_item_type: itemType, p_item_id: itemId, p_action: action });
  if (error) return fail(friendlyError(error, "moderation"));
  revalidatePath("/space/admin");
  return ok(undefined, action === "restore" ? "Restored. Reports on it are cleared." : "Removed. The author has been notified.");
}

export async function reviewAssessment(attemptId: string, status: "qualified" | "not_qualified" | "pending", note: string): Promise<ActionResult> {
  if (!isUuid(attemptId) || !["qualified", "not_qualified", "pending"].includes(status)) return fail("That isn’t a valid review.");
  const text = note.trim();
  if (text.length > 500) return fail("A reviewer note can be at most 500 characters.", "note");
  const viewer = await adminViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.rpc("admin_review_assessment", { p_attempt_id: attemptId, p_status: status, p_note: text || null });
  if (error) return fail(friendlyError(error, "moderation"));
  revalidatePath("/space/admin");
  return ok(undefined, status === "pending" ? "Moved back to pending." : status === "qualified" ? "Marked qualified. The applicant was notified." : "Marked not qualified. The applicant was notified.");
}
