import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PATH_HEADER } from "@/lib/path-header";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Built per call so cookies refreshed by Supabase (which mutate request.cookies) are forwarded too.
  const forward = () => {
    const headers = new Headers(request.headers);
    headers.set(PATH_HEADER, `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return { request: { headers } };
  };
  let response = NextResponse.next(forward());
  response.headers.set("Cache-Control", "private, no-store");
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates, headers) => {
        updates.forEach(({ name, value }) => request.cookies.set(name, value));
        const refreshed = NextResponse.next(forward());
        updates.forEach(({ name, value, options }) => refreshed.cookies.set(name, value, options));
        for (const [key, value] of Object.entries(headers ?? {})) refreshed.headers.set(key, value);
        refreshed.headers.set("Cache-Control", "private, no-store");
        response = refreshed;
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  // Signed-out visitors go to /login and come back afterwards. Only plain page loads are redirected:
  // a Server Action POST would receive the login page's HTML instead of its result. /space/* pages
  // re-check on their own, so this is a convenience that keeps ?next= accurate, not the only guard.
  const { pathname, search } = request.nextUrl;
  if (!data?.claims?.sub && request.method === "GET" && (pathname === "/space" || pathname.startsWith("/space/"))) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    login.searchParams.set("next", `${pathname}${search}`);
    login.searchParams.set("message", "login-required");
    const redirect = NextResponse.redirect(login);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/space", "/space/:path*", "/u/:path*", "/signup", "/login", "/forgot-password", "/reset-password"],
};
