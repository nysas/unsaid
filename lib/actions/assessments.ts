"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, SESSION_ENDED, type ActionResult } from "@/lib/action-types";
import { domains, type Domain } from "@/lib/content";
import { friendlyError } from "@/lib/errors";
import { getViewer } from "@/lib/session";

export async function submitAssessment(domain: string, answers: string[]): Promise<ActionResult<{ attemptId: string }>> {
  if (!(domain in domains)) return fail("That topic doesn’t exist.");
  const cleaned = answers.map((answer) => answer.trim());
  if (cleaned.length !== 5) return fail("Please answer all five prompts.");
  const short = cleaned.findIndex((answer) => answer.length < 10);
  if (short >= 0) return fail(`Answer ${short + 1} needs at least 10 characters.`, String(short));
  const long = cleaned.findIndex((answer) => answer.length > 2000);
  if (long >= 0) return fail(`Answer ${long + 1} is over the 2,000 character limit.`, String(long));

  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { data, error } = await viewer.db.rpc("submit_assessment", { p_domain: domain as Domain, p_answers: cleaned });
  if (error || !data) return fail(friendlyError(error, "assessment"));
  revalidatePath("/space", "layout");
  return ok({ attemptId: data });
}
