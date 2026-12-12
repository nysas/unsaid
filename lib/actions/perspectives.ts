"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, SESSION_ENDED, type ActionResult } from "@/lib/action-types";
import { detectSafetyConcerns } from "@/components/safety-check";
import { friendlyError } from "@/lib/errors";
import { getViewer } from "@/lib/session";
import { isUuid } from "@/lib/validation";

export async function submitPerspective(questionId: string, body: string, isPublic: boolean): Promise<ActionResult> {
  const text = body.trim();
  if (!isUuid(questionId)) return fail("That question can’t be found.");
  if (text.length < 10) return fail("Share a little more — a perspective needs at least 10 characters.", "body");
  if (text.length > 4000) return fail("That’s over the 4,000 character limit.", "body");
  if (detectSafetyConcerns(text).contactInfo) return fail(friendlyError({ message: "PII_DETECTED" }), "body");
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);

  const { error } = await viewer.db.from("perspectives").insert({ question_id: questionId, body: text, is_public: !!isPublic });
  if (error) return fail(friendlyError(error, "perspective"), error.message?.includes("PII_DETECTED") ? "body" : undefined);
  revalidatePath("/space", "layout");
  return ok(undefined, "Your perspective was shared. Thank you.");
}

export async function setPerspectivePublic(id: string, isPublic: boolean): Promise<ActionResult> {
  if (!isUuid(id)) return fail("That perspective can’t be found.");
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { data, error } = await viewer.db.from("perspectives").update({ is_public: !!isPublic }).eq("id", id).select("id");
  if (error || !data?.length) return fail(friendlyError(error, "perspective", "We couldn’t update that. Please try again."));
  revalidatePath("/space", "layout");
  return ok(undefined, isPublic ? "Now shown on your public profile." : "Hidden from your public profile.");
}

export async function deletePerspective(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return fail("That perspective can’t be found.");
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.rpc("delete_perspective", { p_perspective_id: id });
  if (error) return fail(friendlyError(error));
  revalidatePath("/space", "layout");
  return ok(undefined, "Your perspective was deleted.");
}
