"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { useTheme } from "@/components/theme-provider";
import { getUnreadCount } from "@/lib/actions/notifications";
import { saveTheme } from "@/lib/actions/profile";
import type { Theme } from "@/lib/content";

const POLL_MS = 60_000;

/**
 * Client wrapper around <AppShell> for /space: keeps the inbox badge fresh (every minute while the tab is
 * visible, and when it regains focus), persists theme changes to the profile, and adopts the profile's saved
 * theme on first load so it follows the person across devices.
 */
export function SpaceShell({
  user,
  unreadCount,
  profileTheme,
  children,
}: {
  user: { username: string; avatarSeed: string; isAdmin: boolean };
  unreadCount: number;
  profileTheme: Theme;
  children: ReactNode;
}) {
  const [count, setCount] = useState(unreadCount);
  const [seen, setSeen] = useState(unreadCount);
  // A fresh server render (after an action revalidates the layout) wins over the polled value.
  if (seen !== unreadCount) {
    setSeen(unreadCount);
    setCount(unreadCount);
  }

  const { theme, setTheme } = useTheme();
  const adopted = useRef(false);
  useEffect(() => {
    if (adopted.current) return;
    adopted.current = true;
    if (profileTheme !== theme) setTheme(profileTheme);
  }, [profileTheme, theme, setTheme]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      getUnreadCount()
        .then((value) => active && setCount(value))
        .catch(() => undefined);
    };
    const timer = window.setInterval(refresh, POLL_MS);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return (
    <AppShell user={user} unreadCount={count} onThemeChange={(next) => void saveTheme(next)}>
      {children}
    </AppShell>
  );
}
