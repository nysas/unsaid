import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth/auth-frame";
import { SignupForm } from "@/components/auth/auth-forms";
import { getViewer } from "@/lib/session";
import { safeNext } from "@/lib/urls";
import { nextParam, type AuthSearchParams } from "../notices";

export const metadata: Metadata = { title: "Join anonymously" };

export default async function SignupPage({ searchParams }: { searchParams: AuthSearchParams }) {
  const params = await searchParams;
  if (await getViewer()) redirect(safeNext(params.next));
  const next = nextParam(params.next);
  return (
    <AuthFrame
      eyebrow="Join Unsaid"
      title="Start anonymously."
      description="Just an email (kept private) and a username that isn’t your name. That’s all."
      footer={
        <>
          Already have an account?{" "}
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-accent underline-offset-4 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm next={next} />
    </AuthFrame>
  );
}
