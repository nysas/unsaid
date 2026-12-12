"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, SESSION_ENDED, type ActionResult } from "@/lib/action-types";
import { getViewer } from "@/lib/session";
import { isUuid } from "@/lib/validation";

export async function getUnreadCount(): Promise<number> {
  const viewer = await getViewer();
  if (!viewer) return 0;
  const { count } = await viewer.db.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return fail("That notification can’t be found.");
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  if (error) return fail("We couldn’t mark that as read. Please try again.");
  revalidatePath("/space", "layout");
  return ok();
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return fail(SESSION_ENDED);
  const { error } = await viewer.db.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) return fail("We couldn’t mark those as read. Please try again.");
  revalidatePath("/space", "layout");
  return ok(undefined, "All caught up.");
}
