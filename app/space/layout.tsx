import type { ReactNode } from "react";
import { requireViewer } from "@/lib/session";

/**
 * Signed-in guard for everything under /space (the welcome page and the app shell). It sits above every
 * loading.tsx, so a signed-out request gets a real 307 to /login?next=… rather than a streamed redirect.
 * Profile and onboarding checks live in the child layouts and pages, and never redirect to /login.
 */
export default async function SpaceGuard({ children }: { children: ReactNode }) {
  await requireViewer("/space");
  return children;
}
