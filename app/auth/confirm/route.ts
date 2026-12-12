import { NextResponse, type NextRequest } from "next/server";
import { database } from "@/lib/supabase";
import { safeNext } from "@/lib/urls";

export async function GET(request: NextRequest) {
  const db = await database();
  const { searchParams } = request.nextUrl;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");
  // Recovery emails are sent with next=/reset-password; confirmation emails carry the page the person started from.
  const next = safeNext(searchParams.get("next"), type === "recovery" ? "/reset-password" : undefined);
  const response = (path: string) => {
    const result = NextResponse.redirect(new URL(path, process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin));
    result.headers.set("Cache-Control", "private, no-store");
    result.headers.set("Referrer-Policy", "no-referrer");
    return result;
  };

  if (db && token_hash && (type === "email" || type === "signup" || type === "recovery")) {
    const { error } = await db.auth.verifyOtp({ token_hash, type });
    if (!error) return response(next);
  } else if (db && code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return response(next);
  }

  return response(type === "recovery" || next === "/reset-password" ? "/forgot-password?message=expired" : "/login?message=expired");
}
