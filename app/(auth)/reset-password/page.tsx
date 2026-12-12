import { LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { ButtonLink } from "@/components/button";
import { Callout } from "@/components/callout";
import { getViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  // The recovery link signs the person in (see /auth/confirm). Without that session there is nothing to reset.
  const recovering = await getViewer();

  if (!recovering) {
    return (
      <AuthFrame
        eyebrow="Reset password"
        title="That link has expired."
        description="Reset links work once and only for an hour. Request a fresh one and we’ll email it right away."
        footer={
          <>
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-accent underline-offset-4 hover:underline">
              Back to log in
            </Link>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <Callout tone="warning" role="status" title="No active reset link">
            This page needs the link from your email. If you opened it in a different browser, or already used it, it won’t work a second time.
          </Callout>
          <ButtonLink href="/forgot-password?message=expired" size="lg" fullWidth leadingIcon={<LinkIcon aria-hidden />}>
            Request a new link
          </ButtonLink>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      eyebrow="Reset password"
      title="Choose a new password."
      description="Make it something only you would know. You’ll be asked to log in again afterwards."
      footer={
        <>
          Link not working?{" "}
          <Link href="/forgot-password" className="font-semibold text-accent underline-offset-4 hover:underline">
            Request a new one
          </Link>
        </>
      }
    >
      <ResetPasswordForm />
    </AuthFrame>
  );
}
