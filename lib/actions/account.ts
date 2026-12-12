"use server";

import { redirect } from "next/navigation";
import { SESSION_ENDED, type FormResult } from "@/lib/action-types";
import { friendlyError } from "@/lib/errors";
import { getViewer, loadProfile } from "@/lib/session";

function passwordProblem(password: string) {
  if (password.length < 8) return "Use a password of at least 8 characters.";
  if (new TextEncoder().encode(password).length > 72) return "That password is too long — keep it under 72 bytes (emoji and accented letters count as several).";
  return null;
}

export async function changePassword(_previous: FormResult, form: FormData): Promise<FormResult> {
  const current = String(form.get("current") ?? "");
  const password = String(form.get("password") ?? "");
  const confirmation = String(form.get("confirmation") ?? "");
  if (!current) return { error: "Enter your current password.", field: "current" };
  const problem = passwordProblem(password);
  if (problem) return { error: problem, field: "password" };
  if (password !== confirmation) return { error: "The passwords don’t match.", field: "confirmation" };
  if (password === current) return { error: "Choose a password different from your current one.", field: "password" };

  const viewer = await getViewer();
  if (!viewer) return { error: SESSION_ENDED };
  if (!viewer.email) return { error: "We couldn’t verify your account. Log out and use “Forgot password” instead." };

  // A fresh sign-in satisfies Supabase's "secure password change" check and proves it's really you.
  const { error: verify } = await viewer.db.auth.signInWithPassword({ email: viewer.email, password: current });
  if (verify) {
    if (verify.status === 429) return { error: "Too many attempts. Wait a little before trying again." };
    if (verify.code === "invalid_credentials") return { error: "That isn’t your current password.", field: "current" };
    return { error: "We couldn’t verify your current password just now. Try again shortly." };
  }

  const { error } = await viewer.db.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "Choose a password different from your current one.", field: "password" };
    if (error.code === "weak_password") return { error: "Choose a stronger password.", field: "password" };
    if (error.code === "reauthentication_needed") {
      return { error: "For your security, please log out and log back in, then try again. Or use “Forgot password” on the log-in page." };
    }
    if (error.status === 429) return { error: "Too many requests. Wait a little before trying again." };
    return { error: "We couldn’t update your password just now. Try again shortly." };
  }
  return { notice: "Your password has been updated." };
}

export async function deleteAccount(_previous: FormResult, form: FormData): Promise<FormResult> {
  const typed = String(form.get("confirmation") ?? "").trim().toLowerCase();
  const viewer = await getViewer();
  if (!viewer) return { error: SESSION_ENDED };
  const profile = await loadProfile();
  if (profile.status !== "ok") return { error: "We couldn’t load your account just now. Try again shortly." };
  if (typed !== profile.profile.username) return { error: `Type your username, ${profile.profile.username}, exactly to confirm.`, field: "confirmation" };

  const { error } = await viewer.db.rpc("delete_account");
  if (error) return { error: friendlyError(error, "generic", "We couldn’t delete your account just now. Please try again.") };
  await viewer.db.auth.signOut({ scope: "local" });
  redirect("/login?message=account-deleted");
}

