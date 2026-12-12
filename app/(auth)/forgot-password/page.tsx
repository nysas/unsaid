import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { Callout } from "@/components/callout";
import { authNotices, noticeFor, type AuthSearchParams } from "../notices";

export const metadata: Metadata = { title: "Reset your password" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: AuthSearchParams }) {
  const notice = noticeFor((await searchParams).message, { expired: authNotices["reset-expired"] });
  return (
    <AuthFrame
      eyebrow="Forgot password"
      title="It happens."
      description="Enter the email you signed up with and we’ll send you a link to choose a new password."
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-accent underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </>
      }
    >
      {notice && (
        <Callout tone={notice.tone} role="status" className="mb-5">
          {notice.text}
        </Callout>
      )}
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
