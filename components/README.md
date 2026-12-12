# Unsaid component library

Liquid-glass UI kit for Unsaid. Everything is themed through CSS variables on `<html data-theme>`, so components never need to know the active theme.

Import each component from its own file (`@/components/button`, not a barrel). That keeps the server/client boundaries obvious: files marked **client** start with `"use client"`, and the rest can render on the server.

## Foundations

### Tokens (`app/globals.css`)

| Token / utility | Use |
| --- | --- |
| `text-ink`, `text-ink-muted`, `text-ink-subtle` | Primary, secondary and tertiary text on glass. All pass WCAG AA on the glass surfaces. Use `ink-subtle` only for metadata ≥ 12px. |
| `text-accent`, `bg-accent`, `accent-2`, `accent-3`, `accent-ink` | Per-theme pastel accents. `accent-ink` is the dark text colour that goes on accent fills. |
| `lilac periwinkle pink mint honey sky coral` | Static pastels. Status colours: `mint` = success, `honey` = warning, `coral` = danger, `sky` = info. |
| `font-sans` (Manrope) / `font-display` (Bagel Fat One) | `font-display` is the bubbly Y2K headline face. `h1`/`h2` with it get a liquid-chrome fill automatically (see the end of `globals.css`); the face has no italic, so `italic` is ignored. To switch to Sergio Trendy, add its `@font-face` and put it first in `--font-display`. |
| `rounded-pebble` (22px) / `rounded-glass` (28px) | Control radius / panel radius. |
| `ease-soft`, `ease-spring` | Default easing and the bouncy easing used for knobs and stars. |
| `glass` | Standard frosted panel with specular top edge, inner glow and refractive gradient border. Uses `::before`. |
| `glass-strong` | Denser panel for dialogs, popovers and toasts. Use it for anything that floats **inside** another glass element, because a nested `backdrop-filter` can't blur the page behind its ancestor. |
| `glass-subtle` | Faint inset surface for things nested inside glass (tab lists, segmented controls). |
| `glass-pebble` | Soft 3D pill surface for secondary buttons, chips and icon orbs. |
| `pebble-accent` | Pastel gradient pebble used by primary buttons and selected states. |
| `text-glow`, `text-accent-gradient` | Headline glow, and gradient text in the theme accents. |
| `skeleton-shimmer` | Shimmer fill used by `Skeleton`. |

The shorthand `rgb(var(--accent-rgb) / 0.2)` gives you the accent at any alpha.

### Themes (`lib/theme.ts`)

- The `THEME_COOKIE` cookie (`unsaid-theme`) is read in `app/layout.tsx`, which renders `<html data-theme>` on the server, so the page never flashes the wrong theme.
- `applyTheme(theme)` (client only) sets `data-theme` and the cookie.
- `resolveTheme(value)` validates a theme and falls back to `orbit`. `isTheme(value)` is the matching type guard.
- `themeSwatches` holds the static colours used by previews.
- Theme ids and names come from `themes` in `lib/content.ts`.

## Providers (mounted in the root layout)

| Component | Notes |
| --- | --- |
| `ThemeProvider` (client) — `theme-provider.tsx` | `useTheme()` returns `{ theme, setTheme }`. `setTheme` updates the DOM and the cookie. It also wraps children in `MotionConfig reducedMotion="user"`. |
| `ToastProvider` (client) — `toast.tsx` | `useToast()` returns `{ toast({ title, description?, tone?: "neutral" \| "success" \| "error" \| "info", duration? }), dismiss(id) }`. Error toasts go to an assertive live region and the rest to a polite one. While a modal `Dialog` is open, toasts render underneath it. |

**Persisting theme to `profile.theme`:** `ThemeSwitcher`, `ThemePicker` and `AppShell` all take `onChange` / `onThemeChange: (theme) => void`, which fires after the theme is applied. Call your server action from there:

```tsx
<AppShell user={user} onThemeChange={(theme) => saveTheme(theme)}>…</AppShell>
```

## Surfaces

| Component | API |
| --- | --- |
| `GlassPanel` — `glass-panel.tsx` | `as?` (any element), `variant?: "default" \| "strong" \| "subtle"`, `padding?: "none" \| "sm" \| "md" \| "lg"`, `radius?: "md" \| "lg" \| "full"`, `interactive?` (hover lift). Also takes all props of the rendered element. |
| `Card` — `glass-panel.tsx` | A GlassPanel `<article>` with `title`, `description`, `icon`, `actions`, `footer` and `headingLevel?: 2 \| 3 \| 4`. |
| `Callout` — `callout.tsx` | `tone?: "info" \| "success" \| "warning" \| "danger" \| "accent"`, `title`, `icon` (`null` hides it), `role?: "alert" \| "status"`, `action`. Use it for form errors and notices. |
| `EmptyState` — `empty-state.tsx` | `icon`, `title`, `description`, `action`. |
| `Skeleton`, `SkeletonText`, `SkeletonCard` — `skeleton.tsx` | These are `aria-hidden`, so put `aria-busy="true"` on the container that is loading. |

## Actions

| Component | API |
| --- | --- |
| `Button` — `button.tsx` | `variant?: "primary" \| "secondary" \| "ghost" \| "danger"`, `size?: "sm" \| "md" \| "lg"`, `fullWidth`, `leadingIcon`, `trailingIcon`, `loading`, `loadingText`. `type` defaults to `"button"`. While loading it is disabled and sets `aria-busy`. |
| `ButtonLink` | The same styles on a `next/link`. |
| `IconButton` | `label` (required, becomes `aria-label` and the tooltip), `icon`, `variant`, `size`. |
| `buttonStyles({ variant, size, fullWidth, className })` | Class string for anything else that should look like a button. |

## Form controls

All controls render a real `<label>`, wire up `aria-describedby` for the hint and error, and set `aria-invalid` when `error` is set. They work controlled or uncontrolled.

| Component | API |
| --- | --- |
| `Input` (client) — `input.tsx` | `label`, `hideLabel`, `hint`, `error`, `labelAside` (e.g. a "Forgot password?" link), `leading` (icon), `trailing`, `containerClassName`, plus all `<input>` props including `ref`. |
| `PasswordInput` (client) | An `Input` with an accessible show/hide toggle (`aria-pressed`). |
| `PasswordStrength` / `passwordStrength(pw)` — `password-strength.tsx` | Four-segment meter. Returns `{ score 0–4, label, tip, bytes, tooLong }` and enforces the 72-byte limit. Pass it as the input's `hint` so screen readers announce it. |
| `Textarea` (client) — `textarea.tsx` | `label`, `hint`, `error`, `maxLength`, `showCount` (default true), `autoResize` (default true, via `field-sizing`). Near the limit it announces "N characters left". |
| `Select` (client) — `select.tsx` | A native `<select>`: `label`, `options: { value, label, disabled? }[]`, `placeholder`, `hint`, `error`. |
| `SegmentedControl` (client) | `options: { value, label, icon?, disabled? }[]`, `value`, `onChange`, `aria-label` or `aria-labelledby`, `name` (adds a hidden input for forms), `size`, `fullWidth`. It uses radiogroup semantics with arrow, Home and End keys. |
| `Checkbox` — `checkbox.tsx` | A native checkbox with `label` and `description`. |
| `Toggle` (client) — `toggle.tsx` | An iOS-style `role="switch"`: `label`, `description`, `checked` / `defaultChecked`, `onCheckedChange`, `name` (submits `"on"`). |
| `StarRating` (client) — `star-rating.tsx` | Leave out `onChange` for a read-only display: a single `role="img"` labelled "Rated 4.5 out of 5" that supports fractions. Pass `onChange` to make it interactive with native radios. Also takes `label`, `name`, `size`, `captions`, `showCaption`. |
| `Chip` / `Tag` — `chip.tsx` | `selected` together with `onSelectedChange` makes a toggle button with `aria-pressed`. `onRemove` adds a "Remove X" button. Otherwise it renders a static tag. Sizes are `sm` and `md`. |

## Identity & status

| Component | API |
| --- | --- |
| `Avatar` — `avatar.tsx` | `username`, `seed?` (draws the glyph from this instead — use the profile's `avatar_seed`), `size?: "xs" \| "sm" \| "md" \| "lg" \| "xl"`, `decorative`. Draws a deterministic abstract glyph and never uses photos. `avatarGlyph(seedOrUsername)` exposes the recipe. |
| `Badge` — `badge.tsx` | `tone?: "neutral" \| "accent" \| "success" \| "warning" \| "danger" \| "info" \| "qualified"`, `icon`, `title`. |
| `QualifiedBadge` | A pastel pebble with a check icon and a tooltip explaining what "Qualified" means. |
| `CountBadge` | `count`, `max` (default 99), `label` (screen-reader suffix such as "unread"). Renders nothing when the count is 0. |

## Overlays & navigation

| Component | API |
| --- | --- |
| `Dialog` (client) — `dialog.tsx` | Built on the native `<dialog>` with `showModal()`, which gives a focus trap, Esc to close, an inert background and a top-layer backdrop. Props: `open`, `onClose`, `title`, `description`, `footer`, `side?: "center" \| "bottom" \| "right"`, `size?: "sm" \| "md" \| "lg"`, `hideClose`, `dismissible` (default true; covers Esc and backdrop clicks). |
| `Sheet` | A `Dialog` that defaults to `side="bottom"`: a bottom sheet on mobile and a centred dialog from `sm` up. |
| `Tabs` (client) — `tabs.tsx` | `tabs: { id, label, icon?, count?, content, disabled? }[]`, `label` (aria), `value` / `defaultValue` / `onValueChange`, `fullWidth`. WAI-ARIA tabs with arrow, Home and End keys and an animated glass indicator. Only the active panel's content is mounted. |
| `ThemeSwitcher` (client) — `theme-switcher.tsx` | A glass popover button. Props: `onChange`, `align?: "start" \| "end"`, `side?: "bottom" \| "top"`. Esc or an outside click closes it and returns focus to the button. |
| `ThemePicker` (client) | An inline radio grid of theme previews: `onChange`, `columns?: 2 \| 4`, `label`. Use it on the settings page. |
| `ThemeSwatch` | An artwork thumbnail for one theme. |
| `NavBar` — `nav-bar.tsx` | Floating public navigation: `links?`, `signedIn` (shows "Open your space"), `hideAuth`, `next` (appended to the log-in and sign-up links). |
| `AppShell` (client) — `app-shell.tsx` | The layout for `/space`. See below. |
| `Logo`, `LogoMark` — `logo.tsx` | `href` (`null` renders no link), `size`, `markOnly`. The mark is drawn in the theme accent colours. |
| `SiteFooter` — `site-footer.tsx` | Public footer with crisis lines and the "not professional advice" note. |

### AppShell

```tsx
import { AppShell } from "@/components/app-shell";

<AppShell
  user={{ username: profile.username, isAdmin: profile.role === "admin" }}
  unreadCount={unread}
  title="Inbox"
  description="Replies to your questions"
  actions={<ButtonLink href="/space/ask" size="sm">Ask</ButtonLink>}
  onThemeChange={saveThemeAction}
>
  {children}
</AppShell>
```

- On desktop (≥ md) it shows a floating glass sidebar. Below `lg` the sidebar collapses to icons only.
- On mobile it shows a floating bottom dock plus a top bar with the logo, theme switcher and avatar.
- The navigation comes from `defaultAppNav`: Browse `/space`, Ask `/space/ask`, Help `/space/help`, Inbox `/space/inbox` (shows `unreadCount`), Profile `/space/profile`, Settings `/space/settings`, and Admin `/space/admin` (only when `isAdmin`). Settings and Admin set `dockHidden`, so they appear in the desktop sidebar but not the mobile dock (Profile links to Settings, Settings links to Admin). Override the list with `items` (`AppNavItem[]`).
- `user` also takes `avatarSeed` (the profile's `avatar_seed`) for the avatar glyph.
- The active item is the longest `href` that matches the current pathname. Override it with `activeId`.
- It includes a skip link, `<main id="main">`, a sign-out form that calls `signOut` from `lib/auth-actions`, and `aria-current="page"` on the active item.

## Safety

| Component | API |
| --- | --- |
| `detectSafetyConcerns(text)` — `safety-check.ts` (works on server and client) | Returns `{ contactInfo, crisis }`, using the regexes in `lib/content.ts`. |
| `crisisLines` | Tele-MANAS 14416 / 1-800-891-4416 and emergency 112, with `tel:` links. |
| `PrivacyWarning` (client) — `safety.tsx` | `text` (shown when it matches `contactInfo`) or `show`. Animated, in a polite live region. |
| `CrisisSupport` (client) | `text` (shown when it matches `crisisLanguage`) or `show`. With neither prop it is always visible. `variant?: "card" \| "compact"`. |
| `ContentSafetyNotices` (client) | `text`. Shows both notices. Put it directly under the Ask or Reply `Textarea`. |

```tsx
const [body, setBody] = useState("");
<Textarea label="Your question" maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
<ContentSafetyNotices text={body} />
```

The server must re-check posts with `detectSafetyConcerns` (or the database). The client check only helps people catch mistakes; it does not enforce anything.

## Background & motion

- **`AppBackground`** (server) is mounted once in the root layout. It renders the black base, four drifting aurora blobs, the theme artwork (screen-blended and masked at the edges) and the per-theme decorations: twinkling stars and shooting stars for Orbit, a drifting bee with pollen and daisies for Meadow, falling glass petals for Bloom, and bubbles with caustic light for Tide. Decorations switch with CSS alone, and all of them stop under `prefers-reduced-motion`.
- **`Reveal`** (client) fades content in on scroll: `delay`, `y`, `as?: "div" | "li" | "section"`.

## Signed-in app additions

Used by `app/space/**` and `app/u/**`. Server components unless marked **client**.

| Component | Notes |
| --- | --- |
| `PageHeader` — `page-header.tsx` | Page title block for pages inside `AppShell`: `title`, `description`, `eyebrow`, `actions`, `back: { href, label }`. (`AppShell` can't take per-page titles from a layout, so pages render this themselves.) |
| `SpaceShell` (client) — `space/space-shell.tsx` | Wraps `AppShell` for the layout: polls the unread count every minute while visible and on focus, persists theme changes via `saveTheme`, and adopts `profile.theme` on first load. |
| `ChoiceCards` (client) — `space/choice-cards.tsx` | Radio group drawn as selectable glass cards (`legend`, `choices: { value, label, description?, icon? }[]`, `columns`, `compact`, `error`). |
| `AvatarPicker` (client) — `space/avatar-picker.tsx` | Chooses `avatar_seed` from presets or a shuffle; previews with `<Avatar seed>`. |
| `DomainTag`, `domainIcons`, `domainBlurbs`, `isDomain` — `space/domain-meta.tsx` | Topic chip with its icon, and shared topic metadata. |
| `QuestionCard`, `DomainFilter`, `Pagination`, `RelativeTime` — `space/*` | Feed building blocks. `DomainFilter` and `Pagination` are plain links, so every state is a URL. |
| `PerspectiveCard`, `ReplyComposer`, `ReportButton`, `DeleteButton` (client) | The question page. `DeleteButton` always asks for confirmation first. |
| `useRun()` (client) — `space/use-run.ts` | Runs a server action from an event handler with pending state, toasts and error routing (`ActionResult` from `lib/action-types.ts`). |
| `RouteError`, `ProfileUnavailable`, `loading-skeletons` — `space/*` | Shared error boundary body (Retry + Sign out), recoverable "profile didn't load" page, and loading skeletons. |

## Auth (`components/auth/`)

- `SignupForm` also shows a debounced live username availability hint (`checkUsername`), and `LoginForm` offers "Resend confirmation email" when the address is unconfirmed.
- `SignupForm`, `LoginForm`, `ForgotPasswordForm` and `ResetPasswordForm` use `useActionState` with `authenticate` from `lib/auth-actions.ts`. All fields are controlled, and the form's automatic reset is cancelled so nothing is lost after an error. Server errors carry a `field` key, so the matching input is marked invalid and focused.
- `AuthFrame` is the centred glass card used by the auth pages.

## Conventions

- `cn()` joins classes but does not merge conflicts, so avoid passing a `className` that fights a built-in utility.
- Give every icon-only control a label. Icons inside labelled controls get `aria-hidden`.
- Keep motion on `transform` and `opacity`. Motion components respect `MotionConfig reducedMotion="user"`, and CSS animations respect the global reduced-motion rule.
