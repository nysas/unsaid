"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { detectSafetyConcerns } from "@/components/safety-check";
import { fail, ok, SESSION_ENDED, type ActionResult, type FormResult } from "@/lib/action-types";
import { domains, preferences, type Domain } from "@/lib/content";
import { friendlyError } from "@/lib/errors";
import { getViewer } from "@/lib/session";
import { isUuid } from "@/lib/validation";


export async function askQuestion(_previous: FormResult, form: FormData): Promise<FormResult> {
  const domain = String(form.get("domain") ?? "");
  const body = String(form.get("body") ?? "").trim();
  const hopedFor = String(form.get("hoped_for") ?? "").trim();
  const preference = String(form.get("preference") ?? "any");
  const anonymous = form.get("anonymous") === "on";

  if (!(domain in domains)) return { error: "Choose a topic so the right people can find your question.", field: "domain" };
  if (body.length < 10) return { error: "Share a little more — a question needs at least 10 characters.", field: "body" };
  if (body.length > 4000) return { error: "That’s over the 4,000 character limit. Try trimming it down.", field: "body" };
  if (hopedFor.length > 500) return { error: "“What you’re hoping for” can be at most 500 characters.", field: "hoped_for" };
  if (!(preference in preferences)) return { error: "Choose who you’d like to hear from.", field: "preference" };
  if (detectSafetyConcerns(body).contactInfo) return { error: friendlyError({ message: "PII_DETECTED" }), field: "body" };
  if (hopedFor && detectSafetyConcerns(hopedFor).contactInfo) return { error: friendlyError({ message: "PII_DETECTED" }), field: "hoped_for" };

  const viewer = await getViewer();
  if (!viewer) return { error: SESSION_ENDED };

  const { data, error } = await viewer.db
    .from("questions")
    .insert({ domain: domain as Domain, body, hoped_for: hopedFor || null, preference: preference as keyof typeof preferences, is_anonymous: anonymous })
    .select("id")
    .single();
  if (error || !data) {
    const message = friendlyError(error, "question");
    return { error: message, field: error?.message?.includes("PII_DETECTED") ? "body" : undefined };
  }

  revalidatePath("/space", "layout");
  redirect(`/space/questions/${data.id}?posted=1`);
}

export async function deleteQuestion(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return fail("That question can’t be found.");
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.rpc("delete_question", { p_question_id: id });
  if (error) return fail(friendlyError(error));
  revalidatePath("/space", "layout");
  return ok(undefined, "Your question was deleted.");
}
