import { redirect } from "next/navigation";
import { ProfileUnavailable } from "@/components/space/profile-unavailable";
import { SpaceShell } from "@/components/space/space-shell";
import { loadProfile, requireViewer } from "@/lib/session";

/**
 * The signed-in shell. Order matters: signed out → /login?next; signed in but profile unreadable → a
 * recoverable page (never /login, which would bounce straight back); not onboarded → /space/welcome.
 * Each page repeats these checks through `requireMember`, because layouts are not re-run on client navigations.
 */
export default async function SpaceLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer("/space");
  const result = await loadProfile();
  if (result.status !== "ok") return <ProfileUnavailable missing={result.status === "missing"} />;
  const { profile } = result;
  if (!profile.onboarded) redirect("/space/welcome");

  const { count } = await viewer.db.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);

  return (
    <SpaceShell
      user={{ username: profile.username, avatarSeed: profile.avatar_seed, isAdmin: profile.is_admin }}
      unreadCount={count ?? 0}
      profileTheme={profile.theme}
    >
      {children}
    </SpaceShell>
  );
}
