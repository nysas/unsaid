"use server";

import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";
import { safeNext, siteOrigin } from "@/lib/urls";
import { USERNAME_PATTERN } from "@/lib/validation";

export type AuthMode = "signup" | "login" | "forgot-password" | "reset-password";
export type FormState = {
  error?: string;
  notice?: string;
  /** Which field the error belongs to, so the form can mark it invalid and focus it. */
  field?: "email" | "username" | "password" | "confirmation" | "guidelines";
  /** The address is registered but unconfirmed, so the form can offer to resend the confirmation email. */
  canResend?: boolean;
};

export type UsernameStatus = "available" | "taken" | "invalid" | "unknown";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function passwordProblem(password: string) {
  if (password.length < 8) return "Use a password of at least 8 characters.";
  if (new TextEncoder().encode(password).length > 72) return "That password is too long — keep it under 72 bytes (emoji and accented letters count as several).";
  return null;
}

/** Live availability hint for the signup form. The same RPC the signup hook and trigger rely on. */
export async function checkUsername(value: string): Promise<UsernameStatus> {
  const username = value.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) return "invalid";
  const db = await database();
  if (!db) return "unknown";
  const { data, error } = await db.rpc("username_available", { p_username: username });
  if (error || typeof data !== "boolean") return "unknown";
  return data ? "available" : "taken";
}

/** Sends the confirmation email again for an address that signed up but never confirmed. */
export async function resendConfirmation(email: string, next?: string): Promise<FormState> {
  const address = email.trim();
  if (!EMAIL_PATTERN.test(address)) return { error: "Enter a valid email address.", field: "email" };
  const db = await database();
  if (!db) return { error: "Account access is temporarily unavailable. Please try again later." };
  const confirm = new URL("/auth/confirm", await siteOrigin());
  confirm.searchParams.set("next", safeNext(next));
  const { error } = await db.auth.resend({ type: "signup", email: address, options: { emailRedirectTo: confirm.toString() } });
  if (error?.status === 429) return { error: "A confirmation email was sent a moment ago. Check your inbox, or wait a little before asking again." };
  if (error) return { error: "We couldn’t resend the email just now. Try again shortly." };
  return { notice: "Confirmation email sent. It can take a minute to arrive — check your spam folder too." };
}

export async function authenticate(mode: AuthMode, _previous: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));

  // Validate before touching the network so errors are useful even when auth is unavailable.
  if (mode !== "reset-password" && !EMAIL_PATTERN.test(email)) return { error: "Enter a valid email address.", field: "email" };

  let username = "";
  if (mode === "signup") {
    username = String(form.get("username") ?? "").trim().toLowerCase();
    if (!USERNAME_PATTERN.test(username)) {
      return { error: "Usernames are 3–24 characters: lowercase letters, numbers and underscores only.", field: "username" };
    }
    const problem = passwordProblem(password);
    if (problem) return { error: problem, field: "password" };
    if (form.get("guidelines") !== "on") return { error: "Please agree to the community guidelines to continue.", field: "guidelines" };
  }

  if (mode === "reset-password") {
    const problem = passwordProblem(password);
    if (problem) return { error: problem, field: "password" };
    if (password !== form.get("confirmation")) return { error: "The passwords don’t match.", field: "confirmation" };
  }

  const db = await database();
  if (!db) return { error: "Account access is temporarily unavailable. Please try again later." };

  const confirm = new URL("/auth/confirm", await siteOrigin());
  confirm.searchParams.set("next", mode === "forgot-password" ? "/reset-password" : next);

  if (mode === "signup") {
    // The same RPC the signup hook and the trigger use, so a taken name is reported as a field error up front.
    const { data: available } = await db.rpc("username_available", { p_username: username });
    if (available === false) return { error: "That username is taken. Try another one.", field: "username" };

    const { data, error } = await db.auth.signUp({
      email,
      password,
      // A database trigger creates the profile from this username.
      options: { emailRedirectTo: confirm.toString(), data: { username } },
    });
    if (error) {
      const text = error.message ?? "";
      if (error.status === 429) return { error: "Too many requests. Wait a little before trying again." };
      if (error.code === "weak_password") return { error: "Choose a stronger password.", field: "password" };
      if (error.code === "user_already_exists") return { notice: "Check your inbox for an account confirmation link. If you already have an account, sign in." };
      // The Before User Created hook reports these as 409 / 422 with the code as the message.
      if (error.status === 409 || text.includes("USERNAME_TAKEN")) return { error: "That username is taken. Try another one.", field: "username" };
      if (text.includes("USERNAME_INVALID")) return { error: "Usernames are 3–24 characters: lowercase letters, numbers and underscores only.", field: "username" };
      // Without the hook (or when two signups race) Auth hides the trigger's reason behind a generic 500.
      // Ask again: if the name is gone it was taken; otherwise we don't know, and say so neutrally.
      if (error.status === 500 || /database error/i.test(text)) {
        const { data: stillAvailable } = await db.rpc("username_available", { p_username: username });
        if (stillAvailable === false) return { error: "That username was just taken. Try another one.", field: "username" };
      }
      return { error: "We couldn’t create your account just now. Please try again in a moment." };
    }
    if (data.session) redirect(next);
    return { notice: "Check your inbox for a confirmation link to finish creating your account." };
  }

  if (mode === "login") {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed") return { error: "Confirm your email using the link in your inbox before you sign in.", canResend: true };
    if (error?.status === 429) return { error: "Too many attempts. Wait a little before trying again." };
    if (error?.code === "invalid_credentials") return { error: "That email and password don’t match. Try again or reset your password.", field: "password" };
    if (error) return { error: "We couldn’t sign you in just now. Try again shortly." };
    redirect(next);
  }

  if (mode === "forgot-password") {
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: confirm.toString() });
    if (error?.status === 429) return { error: "Too many requests. Wait a little before trying again." };
    if (error && error.code !== "user_not_found") return { error: "We couldn’t request a link just now. Try again shortly." };
    return { notice: "If an account exists for that email, a reset link is on its way. It expires in an hour." };
  }

  const { error } = await db.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "Choose a password different from your current one.", field: "password" };
    if (error.code === "weak_password") return { error: "Choose a stronger password.", field: "password" };
    return { error: "This link may have expired. Request a new reset link and try again." };
  }
  await db.auth.signOut();
  redirect("/login?message=password-updated");
}

export async function signOut() {
  const db = await database();
  if (db) await db.auth.signOut({ scope: "local" });
  redirect("/login");
}
