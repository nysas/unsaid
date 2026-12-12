import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { PageHeader } from "@/components/page-header";
import {
  AppearanceSettings,
  ChangePasswordForm,
  DeleteAccount,
  NotificationSettings,
  RoleSettings,
  SettingsSection,
  SignOutButton,
} from "@/components/space/settings-forms";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile, email } = await requireMember("/space/settings");
  return (
    <>
      <PageHeader
        title="Settings"
        description="Notifications, how Unsaid looks, and your account."
        actions={
          profile.is_admin ? (
            <ButtonLink href="/space/admin" variant="secondary" size="sm" leadingIcon={<ShieldCheck aria-hidden />}>
              Admin
            </ButtonLink>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-6">
        <SettingsSection id="notifications" title="Notifications" description="Choose what lands in your inbox. Safety notices can’t be switched off.">
          <NotificationSettings perspectives={profile.notify_perspectives} feedback={profile.notify_feedback} />
        </SettingsSection>

        <SettingsSection id="appearance" title="Appearance" description="Pick the mood. It follows you across devices.">
          <AppearanceSettings />
        </SettingsSection>

        <SettingsSection id="usage" title="How you use Unsaid">
          <RoleSettings wantsToAsk={profile.wants_to_ask} wantsToHelp={profile.wants_to_help} />
        </SettingsSection>

        <SettingsSection id="password" title="Password" description={email ? <>Signed in as <span className="font-semibold text-ink">{email}</span>. Only you see your email.</> : undefined}>
          <ChangePasswordForm email={email} />
        </SettingsSection>

        <SettingsSection id="session" title="Sign out" description="You’ll need your email and password to come back.">
          <div>
            <SignOutButton />
          </div>
        </SettingsSection>

        <SettingsSection id="delete" title="Delete account" description="Permanently remove your account and everything you’ve posted." tone="danger">
          <DeleteAccount username={profile.username} />
        </SettingsSection>
      </div>
    </>
  );
}
