"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { detectSafetyConcerns } from "@/components/safety-check";
import { fail, ok, SESSION_ENDED, type ActionResult, type FormResult } from "@/lib/action-types";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import { friendlyError } from "@/lib/errors";
import { getViewer } from "@/lib/session";
import { AVATAR_SEED_PATTERN, USERNAME_PATTERN } from "@/lib/validation";

const ONE_YEAR = 60 * 60 * 24 * 365;

async function rememberTheme(theme: string) {
  (await cookies()).set(THEME_COOKIE, theme, { path: "/", maxAge: ONE_YEAR, sameSite: "lax", httpOnly: false });
}

/** Called by the theme switcher: the cookie is already set client-side, this persists it to profile.theme. */
export async function saveTheme(theme: string): Promise<void> {
  if (!isTheme(theme)) return;
  const viewer = await getViewer();
  if (!viewer) return;
  await viewer.db.from("profiles").update({ theme }).eq("id", viewer.id);
}

export async function completeOnboarding(_previous: FormResult, form: FormData): Promise<FormResult> {
  const intent = String(form.get("intent") ?? "");
  const bio = String(form.get("bio") ?? "").trim();
  const avatarSeed = String(form.get("avatar_seed") ?? "").trim().toLowerCase();
  const theme = String(form.get("theme") ?? "");
  if (intent !== "ask" && intent !== "help" && intent !== "both") return { error: "Choose how you’d like to start — you can change it any time.", field: "intent" };
  if (bio.length > 500) return { error: "Your bio can be at most 500 characters.", field: "bio" };
  if (bio && detectSafetyConcerns(bio).contactInfo) return { error: friendlyError({ message: "PII_DETECTED" }), field: "bio" };
  if (avatarSeed && !AVATAR_SEED_PATTERN.test(avatarSeed)) return { error: "That avatar isn’t valid. Pick another one.", field: "avatar_seed" };

  const viewer = await getViewer();
  if (!viewer) return { error: SESSION_ENDED };
  const { error } = await viewer.db
    .from("profiles")
    .update({
      wants_to_ask: intent !== "help",
      wants_to_help: intent !== "ask",
      bio,
      ...(avatarSeed ? { avatar_seed: avatarSeed } : {}),
      ...(isTheme(theme) ? { theme } : {}),
      onboarded: true,
    })
    .eq("id", viewer.id);
  if (error) return { error: friendlyError(error, "profile"), field: error.message?.includes("PII_DETECTED") ? "bio" : undefined };
  if (isTheme(theme)) await rememberTheme(theme);
  revalidatePath("/space", "layout");
  redirect(intent === "help" ? "/space/assessments" : intent === "ask" ? "/space/ask" : "/space");
}

export async function updateProfile(input: { username: string; bio: string; avatarSeed: string }): Promise<ActionResult> {
  const username = input.username.trim().toLowerCase();
  const bio = input.bio.trim();
  const avatarSeed = input.avatarSeed.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) return fail("Usernames are 3–24 characters: lowercase letters, numbers and underscores.", "username");
  if (bio.length > 500) return fail("Your bio can be at most 500 characters.", "bio");
  if (bio && detectSafetyConcerns(bio).contactInfo) return fail(friendlyError({ message: "PII_DETECTED" }), "bio");
  if (!AVATAR_SEED_PATTERN.test(avatarSeed)) return fail("That avatar isn’t valid. Pick another one.");

  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { data: current } = await viewer.db.from("profiles").select("username").eq("id", viewer.id).maybeSingle();
  if (current && current.username !== username) {
    const { data: available } = await viewer.db.rpc("username_available", { p_username: username });
    if (available === false) return fail("That username is taken. Try another one.", "username");
  }
  const { error } = await viewer.db.from("profiles").update({ username, bio, avatar_seed: avatarSeed }).eq("id", viewer.id);
  if (error) return fail(friendlyError(error, "profile"), error.code === "23505" ? "username" : error.message?.includes("PII_DETECTED") ? "bio" : undefined);
  revalidatePath("/space", "layout");
  revalidatePath(`/u/${username}`);
  return ok(undefined, "Profile updated.");
}

export async function updateRoles(input: { wantsToAsk: boolean; wantsToHelp: boolean }): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.from("profiles").update({ wants_to_ask: !!input.wantsToAsk, wants_to_help: !!input.wantsToHelp }).eq("id", viewer.id);
  if (error) return fail(friendlyError(error, "profile"));
  revalidatePath("/space", "layout");
  return ok();
}

export async function updateNotificationPrefs(prefs: { notifyPerspectives?: boolean; notifyFeedback?: boolean }): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const update: { notify_perspectives?: boolean; notify_feedback?: boolean } = {};
  if (typeof prefs.notifyPerspectives === "boolean") update.notify_perspectives = prefs.notifyPerspectives;
  if (typeof prefs.notifyFeedback === "boolean") update.notify_feedback = prefs.notifyFeedback;
  const { error } = await viewer.db.from("profiles").update(update).eq("id", viewer.id);
  if (error) return fail("We couldn’t save that. Please try again.");
  revalidatePath("/space/settings");
  return ok();
}
