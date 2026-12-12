import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PATH_HEADER } from "@/lib/path-header";
import { safeNext } from "@/lib/urls";
import { database } from "@/lib/supabase";
import type { Tables } from "@/lib/database.types";

export type Profile = Tables<"profiles">;
export type Db = NonNullable<Awaited<ReturnType<typeof database>>>;
export type Viewer = { db: Db; id: string; email?: string };

/**
 * The signed-in person for this request, or null. Uses `getClaims()` (verifies the JWT) rather than
 * trusting the cookie. One lookup per request, shared by layouts, pages and actions.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const db = await database();
  if (!db) return null;
  const { data, error } = await db.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { db, id: claims.sub, email: typeof claims.email === "string" ? claims.email : undefined };
});

const loginUrl = (next: string) => `/login?next=${encodeURIComponent(next)}&message=login-required`;

/** The path being requested, as set by the proxy (layouts can't read the URL themselves). */
async function requestedPath(fallback: string) {
  return safeNext((await headers()).get(PATH_HEADER), fallback);
}

/** Redirects to /login?next=… when nobody is signed in. `next` is the fallback when the proxy didn't tell us the path. */
export async function requireViewer(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(loginUrl(await requestedPath(next)));
  return viewer;
}

export type ProfileResult = { status: "ok"; profile: Profile } | { status: "missing" } | { status: "error" };

/** Loads the viewer's profile row, distinguishing "no row" from "the query failed". Never redirects. */
export const loadProfile = cache(async (): Promise<ProfileResult> => {
  const viewer = await getViewer();
  if (!viewer) return { status: "error" };
  const { data, error } = await viewer.db.from("profiles").select("*").eq("id", viewer.id).maybeSingle();
  if (error) return { status: "error" };
  return data ? { status: "ok", profile: data } : { status: "missing" };
});

export class ProfileUnavailableError extends Error {
  constructor() {
    super("PROFILE_UNAVAILABLE");
  }
}

/**
 * For pages inside /space. Signed out → /login. A valid session whose profile can't be loaded throws
 * `ProfileUnavailableError` (rendered by app/space/error.tsx with Retry + Sign out) and is NEVER sent to
 * /login, which would loop back to /space. Not yet onboarded → /space/welcome.
 */
export async function requireMember(path: string) {
  const viewer = await requireViewer(path);
  const result = await loadProfile();
  if (result.status !== "ok") throw new ProfileUnavailableError();
  if (!result.profile.onboarded) redirect("/space/welcome");
  return { ...viewer, profile: result.profile };
}

/** Same as `requireMember` but without the onboarding redirect, for /space/welcome. */
export async function requireProfile(path: string) {
  const viewer = await requireViewer(path);
  const result = await loadProfile();
  if (result.status !== "ok") throw new ProfileUnavailableError();
  return { ...viewer, profile: result.profile };
}

/** Admin-only pages 404 for everyone else so the surface isn't advertised. */
export async function requireAdmin(path: string) {
  const member = await requireMember(path);
  return member.profile.is_admin ? member : null;
}
