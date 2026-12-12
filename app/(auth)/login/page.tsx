import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth/auth-frame";
import { LoginForm } from "@/components/auth/auth-forms";
import { Callout } from "@/components/callout";
import { getViewer } from "@/lib/session";
import { safeNext } from "@/lib/urls";
import { nextParam, noticeFor, type AuthSearchParams } from "../notices";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: AuthSearchParams }) {
  const params = await searchParams;
  // Already signed in: skip the form. (The profile is checked inside /space, which never sends anyone back here.)
  if (await getViewer()) redirect(safeNext(params.next));
  const next = nextParam(params.next);
  const notice = noticeFor(params.message);
  return (
    <AuthFrame
      eyebrow="Welcome back"
      title="Pick up where you left off."
      footer={
        <>
          New here?{" "}
          <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-semibold text-accent underline-offset-4 hover:underline">
            Create an anonymous account
          </Link>
        </>
      }
    >
      {notice && (
        <Callout tone={notice.tone} role="status" className="mb-5">
          {notice.text}
        </Callout>
      )}
      <LoginForm next={next} />
    </AuthFrame>
  );
}
