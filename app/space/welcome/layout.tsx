import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireProfile } from "@/lib/session";

/** Lives above loading.tsx so an already-onboarded person gets a real 307 to /space, not a streamed redirect. */
export default async function WelcomeLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireProfile("/space/welcome");
  if (profile.onboarded) redirect("/space");
  return children;
}
