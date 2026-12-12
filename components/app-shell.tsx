"use client";

import { Bell, Compass, HandHeart, LogOut, PenLine, Settings, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { CountBadge } from "@/components/badge";
import { cn } from "@/components/cn";
import { Logo } from "@/components/logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import type { Theme } from "@/lib/content";
import { signOut } from "@/lib/auth-actions";

export type AppNavItem = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shows a count bubble (e.g. unread notifications). */
  count?: number;
  /** Only shown when the user is an admin. */
  adminOnly?: boolean;
  /** Keeps the item out of the mobile dock (it stays in the desktop sidebar). */
  dockHidden?: boolean;
};

export const defaultAppNav: AppNavItem[] = [
  { id: "home", href: "/space", label: "Browse", icon: Compass },
  { id: "ask", href: "/space/ask", label: "Ask", icon: PenLine },
  { id: "help", href: "/space/help", label: "Help", icon: HandHeart },
  { id: "inbox", href: "/space/inbox", label: "Inbox", icon: Bell },
  { id: "profile", href: "/space/profile", label: "Profile", icon: UserRound },
  { id: "settings", href: "/space/settings", label: "Settings", icon: Settings, dockHidden: true },
  { id: "admin", href: "/space/admin", label: "Admin", icon: ShieldCheck, adminOnly: true, dockHidden: true },
];

export type AppShellProps = {
  user: { username: string; avatarSeed?: string; isAdmin?: boolean };
  /** Unread notifications; shown on the Inbox item. */
  unreadCount?: number;
  items?: AppNavItem[];
  /** Page heading shown at the top of the content column. */
  title?: ReactNode;
  description?: ReactNode;
  /** Controls placed to the right of the title. */
  actions?: ReactNode;
  /** Persist theme changes (e.g. to profile.theme). The cookie is always updated. */
  onThemeChange?: (theme: Theme) => void;
  /** Override the active item (defaults to matching the current pathname). */
  activeId?: string;
  children: ReactNode;
};

/**
 * Layout for the signed-in /space area: a floating glass sidebar on desktop and a
 * floating glass dock at the bottom on mobile. Includes theme switcher and sign out.
 */
export function AppShell({ user, unreadCount = 0, items = defaultAppNav, title, description, actions, onThemeChange, activeId, children }: AppShellProps) {
  const pathname = usePathname();
  const visible = items
    .filter((item) => !item.adminOnly || user.isAdmin)
    .map((item) => (item.id === "inbox" && item.count === undefined ? { ...item, count: unreadCount } : item));
  const active = activeId ?? [...visible].sort((a, b) => b.href.length - a.href.length).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.id;

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="pebble-accent fixed left-4 top-4 z-[70] -translate-y-24 rounded-full px-4 py-2 text-sm font-semibold transition focus:translate-y-0"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="glass fixed bottom-4 left-4 top-4 z-40 hidden w-[4.75rem] flex-col rounded-glass p-3 md:flex lg:w-60">
        <div className="flex h-12 items-center justify-center lg:justify-start lg:px-2">
          <Logo href="/space" size="sm" className="lg:hidden" markOnly />
          <Logo href="/space" size="sm" className="hidden lg:inline-flex" />
        </div>
        <nav aria-label="Space" className="mt-6 flex-1">
          <ul className="flex flex-col gap-1.5">
            {visible.map((item) => (
              <li key={item.id}>
                <SidebarLink item={item} active={item.id === active} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col items-center gap-3 border-t border-white/8 pt-3 lg:items-stretch">
          <ThemeSwitcher side="top" align="start" onChange={onThemeChange} className="lg:self-start" />
          <div className="flex items-center gap-2.5 lg:px-1">
            <Avatar username={user.username} seed={user.avatarSeed} size="sm" decorative />
            <span className="hidden min-w-0 flex-1 truncate text-sm font-semibold lg:block">{user.username}</span>
            <form action={signOut} className="hidden lg:block">
              <button
                type="submit"
                aria-label="Sign out"
                title="Sign out"
                className="flex size-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-white/10 hover:text-ink"
              >
                <LogOut aria-hidden className="size-4" />
              </button>
            </form>
          </div>
          <form action={signOut} className="lg:hidden">
            <button
              type="submit"
              aria-label="Sign out"
              title="Sign out"
              className="flex size-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-white/10 hover:text-ink"
            >
              <LogOut aria-hidden className="size-4" />
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 px-3 pt-3 md:hidden">
        <div className="glass flex h-14 items-center gap-2 rounded-full pl-4 pr-2">
          <Logo href="/space" size="sm" className="mr-auto" />
          <ThemeSwitcher onChange={onThemeChange} />
          <Link href="/space/profile" aria-label="Your profile" className="rounded-full">
            <Avatar username={user.username} seed={user.avatarSeed} size="sm" decorative />
          </Link>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="px-4 pb-32 pt-6 outline-none sm:px-6 md:pb-12 md:pl-[7.5rem] md:pr-8 md:pt-10 lg:pl-[18.5rem]">
        <div className="mx-auto max-w-3xl">
          {(title || actions) && (
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                {title && <h1 className="font-display text-4xl italic leading-tight tracking-tight text-ink sm:text-5xl">{title}</h1>}
                {description && <p className="mt-2 max-w-xl text-[0.9375rem] leading-relaxed text-ink-muted">{description}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile dock */}
      <nav aria-label="Space" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 md:hidden">
        <ul className="glass flex w-full max-w-md items-stretch justify-between gap-0.5 rounded-full p-1.5">
          {visible
            .filter((item) => !item.dockHidden)
            .map((item) => (
            <li key={item.id} className="flex-1">
              <DockLink item={item} active={item.id === active} />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function SidebarLink({ item, active }: { item: AppNavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={item.label}
      className={cn(
        "relative flex h-12 items-center justify-center gap-3 rounded-pebble text-sm font-semibold transition-colors lg:justify-start lg:px-3.5",
        active ? "text-ink" : "text-ink-muted hover:bg-white/6 hover:text-ink",
      )}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          aria-hidden
          className="glass-pebble absolute inset-0 rounded-pebble"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        />
      )}
      <span className="relative">
        <Icon aria-hidden className={cn("size-5", active && "text-accent")} />
        {item.count ? <CountBadge count={item.count} label="unread" className="absolute -right-2.5 -top-2 lg:hidden" /> : null}
      </span>
      <span className="relative hidden flex-1 lg:inline">{item.label}</span>
      <span className="sr-only lg:hidden">{item.label}</span>
      {item.count ? <CountBadge count={item.count} label="unread" className="relative hidden lg:inline-flex" /> : null}
    </Link>
  );
}

function DockLink({ item, active }: { item: AppNavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[0.6875rem] font-semibold transition-colors",
        active ? "text-accent-ink" : "text-ink-muted active:bg-white/10",
      )}
    >
      {active && (
        <motion.span
          layoutId="dock-active"
          aria-hidden
          className="pebble-accent absolute inset-0 rounded-full"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative">
        <Icon aria-hidden className="size-5" />
        {item.count ? <CountBadge count={item.count} label="unread" className="absolute -right-3 -top-1.5" /> : null}
      </span>
      <span className="relative">{item.label}</span>
    </Link>
  );
}
