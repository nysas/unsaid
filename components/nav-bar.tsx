import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { cn } from "@/components/cn";
import { Logo } from "@/components/logo";
import { ThemeSwitcher } from "@/components/theme-switcher";

export type NavLink = { href: string; label: string };

export type NavBarProps = {
  links?: NavLink[];
  /** When true, shows "Open your space" instead of log in / sign up. */
  signedIn?: boolean;
  /** Hide the auth buttons (e.g. on the auth pages themselves). */
  hideAuth?: boolean;
  /** Path to return to after login/signup, appended as ?next=. */
  next?: string;
  className?: string;
};

const defaultLinks: NavLink[] = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#safety", label: "Safety" },
  { href: "/guidelines", label: "Guidelines" },
];

/** Floating glass navigation for public pages (landing, guidelines, auth). */
export function NavBar({ links = defaultLinks, signedIn, hideAuth, next, className }: NavBarProps) {
  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <header className={cn("sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4", className)}>
      <nav aria-label="Main" className="glass mx-auto flex h-14 max-w-6xl items-center gap-2 rounded-full py-2 pl-4 pr-2 sm:h-16 sm:pl-5 sm:pr-3">
        <Logo size="sm" className="mr-auto sm:[&>svg]:size-7 sm:[&>span]:text-2xl" />
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-muted transition hover:bg-white/8 hover:text-ink">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <ThemeSwitcher className="md:ml-2" />
        {!hideAuth &&
          (signedIn ? (
            <ButtonLink href="/space" size="sm">
              Open your space
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href={`/login${query}`} variant="ghost" size="sm" className="px-3 max-[359px]:hidden">
                Log in
              </ButtonLink>
              <ButtonLink href={`/signup${query}`} size="sm">
                <span>
                  Join<span className="hidden sm:inline"> anonymously</span>
                </span>
              </ButtonLink>
            </>
          ))}
      </nav>
    </header>
  );
}
