import "server-only";
import { headers } from "next/headers";

export const DEFAULT_NEXT = "/space";

/** Only allow same-origin relative paths (e.g. "/space/inbox"), never "//evil.com" or "https://…". */
export function safeNext(value: unknown, fallback = DEFAULT_NEXT) {
  const next = typeof value === "string" ? value.trim() : "";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || /[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://unsaid.local");
    if (url.origin !== "http://unsaid.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Public origin for links in auth emails: the configured site URL, else the host this request came in on. */
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return new URL(process.env.NEXT_PUBLIC_SITE_URL).origin;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  if (!host) throw new Error("Cannot determine the site origin for auth links.");
  const proto = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}
