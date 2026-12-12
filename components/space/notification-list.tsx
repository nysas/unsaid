"use client";

import { BadgeCheck, Bell, CheckCheck, Heart, MessageCircleHeart, ShieldAlert, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/button";
import { cn } from "@/components/cn";
import { GlassPanel } from "@/components/glass-panel";
import { RelativeTime } from "@/components/space/relative-time";
import { useRun } from "@/components/space/use-run";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";

export type NotificationView = {
  id: string;
  kind: "new_perspective" | "feedback_received" | "content_removed" | "assessment_reviewed";
  title: string;
  detail?: string;
  href: string;
  created_at: string;
  read: boolean;
};

const icons: Record<NotificationView["kind"], LucideIcon> = {
  new_perspective: MessageCircleHeart,
  feedback_received: Heart,
  content_removed: ShieldAlert,
  assessment_reviewed: BadgeCheck,
};

export function NotificationList({ items }: { items: NotificationView[] }) {
  const { run, pending } = useRun();
  const unread = items.filter((item) => !item.read).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-muted" role="status">
          {unread === 0 ? "You’re all caught up." : `${unread} unread`}
        </p>
        <Button variant="secondary" size="sm" disabled={unread === 0} loading={pending} leadingIcon={<CheckCheck aria-hidden />} onClick={() => run(() => markAllNotificationsRead(), { success: false })}>
          Mark all read
        </Button>
      </div>
      <ul className="flex flex-col gap-3" aria-label="Notifications">
        {items.map((item) => {
          const Icon = icons[item.kind] ?? Bell;
          return (
            <li key={item.id}>
              <GlassPanel
                as="div"
                padding="sm"
                interactive
                className={cn("relative flex items-start gap-3.5 sm:p-4", !item.read && "shadow-[inset_0_0_0_1.5px_rgb(var(--accent-rgb)/0.55)]")}
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", item.read ? "glass-pebble text-ink-muted" : "pebble-accent")} aria-hidden>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    onClick={() => {
                      if (!item.read) void markNotificationRead(item.id);
                    }}
                    className="text-[0.9375rem] font-semibold leading-snug text-ink after:absolute after:inset-0 after:rounded-glass focus-visible:outline-offset-4"
                  >
                    {item.title}
                    {!item.read && <span className="sr-only"> (unread)</span>}
                  </Link>
                  {item.detail && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-muted">{item.detail}</p>}
                  <RelativeTime iso={item.created_at} className="mt-1.5 block text-xs text-ink-subtle" />
                </div>
                {!item.read && <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-accent shadow-[0_0_10px_rgb(var(--accent-rgb)/0.8)]" />}
              </GlassPanel>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
