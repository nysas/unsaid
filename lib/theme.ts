import { themes, type Theme } from "@/lib/content";

/** Cookie that stores the visitor's theme so the server can render it without a flash. */
export const THEME_COOKIE = "unsaid-theme";
export const DEFAULT_THEME: Theme = "orbit";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && themes.some((theme) => theme.id === value);
}

export function resolveTheme(value: unknown): Theme {
  return isTheme(value) ? value : DEFAULT_THEME;
}

/** Static swatch colours used by theme previews (mirrors the tokens in globals.css). */
export const themeSwatches: Record<Theme, { accent: string; accent2: string; accent3: string; glow: string }> = {
  orbit: { accent: "#cdbfff", accent2: "#aebcff", accent3: "#f2b8ff", glow: "#6d28d9" },
  meadow: { accent: "#ffd98f", accent2: "#fff1c9", accent3: "#c6e8b0", glow: "#b45309" },
  bloom: { accent: "#f8c6ea", accent2: "#dcc0ff", accent3: "#ffd0e4", glow: "#a21caf" },
  tide: { accent: "#a9dcff", accent2: "#a6f3e1", accent3: "#c7d0ff", glow: "#0369a1" },
};

/**
 * Client-only: applies a theme immediately and persists it in the theme cookie.
 * Logged-in surfaces should additionally save it to `profile.theme`.
 */
export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`;
}
