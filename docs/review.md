# Unsaid Code Review Report

Scope: Read-only security, privacy, authorization, business-rule, and correctness review of `/Users/nysa/.t3/projects/unsaid` across `supabase/migrations/*.sql`, `supabase/CONTRACT.md`, `supabase/tests/*`, `proxy.ts`, `lib/**`, `app/**`, and `components/**`.

## Verification Summary

- **TypeScript (`npm run typecheck`)**: Passed (0 errors).
- **ESLint (`npm run lint`)**: Passed (0 errors, 1 pre-existing warning in `postcss.config.mjs:1`).
- **Database tests (`bash supabase/tests/local.sh`)**: Passed against a disposable local PostgreSQL 17 cluster (migrations `0001`–`0005`, `permissions.sql`, `rate_limits.sql`, concurrent question inserts, and concurrent signup race tests).
- **Client type inference (`supabase/tests/client.types.ts`)**: Passed (`tsc --ignoreConfig --noEmit --strict`).
- **Live Supabase Auth / hosted dashboard config**: Not directly testable locally (`before_user_created` HTTP 409/422 integration with GoTrue, hosted Site URL / redirect allowlist, SMTP, `reauthentication_needed`) — marked **unconfirmed** where runtime Auth server behavior is involved.

## What Holds Up Well

Before the findings, the core security boundaries are well-engineered:
- **Anonymity / privacy**: `browse_questions`, `question_perspectives`, `received_feedback`, `my_reputation`, `public_profiles`, and `public_perspectives` use `security_barrier = true`, omit `author_id` and `rater_id`, and base tables revoke all default privileges with strict `auth.uid()` RLS policies. Admin queues (`admin_report_queue`) omit both author and reporter identities.
- **Privilege escalation**: `is_admin`, `status`, `report_count`, `helpful_count`, and `assessment_attempts` cannot be written by `authenticated` (enforced by column-level grants and RLS `WITH CHECK`). All `SECURITY DEFINER` functions set `search_path = ''`, revoke `PUBLIC`/`anon`/`authenticated` execute grants appropriately, and admin RPCs enforce `private.require_admin()`.
- **Auth & Server Actions**: Every server action re-checks `getViewer()` (via `getClaims()`), `safeNext()` blocks `//`, `/\`, control characters, and off-origin redirects, `/space` separates missing-session redirects from `ProfileUnavailable` / `RouteError` so profile failures never cause a `/space` ↔ `/login` redirect loop, and `/space/admin` returns 404 for non-admins.
- **Business rules**: `private.rate_limit()` serializes per-actor/table bursts with `pg_advisory_xact_lock` in an `AFTER INSERT` trigger (so rejected writes and deleted posts do not bypass or waste quota), `check_post()`/`check_feedback()`/`check_report()` enforce self-reply, assessment, trust, asker-only feedback detail, and 3-distinct-report auto-hide rules at the database layer.

---

## Findings

### 1. [HIGH] Untrusted `X-Forwarded-Host` / `Host` headers in auth email redirect URLs when `NEXT_PUBLIC_SITE_URL` is unset

- **Location**: [`lib/urls.ts:20-27`](/Users/nysa/.t3/projects/unsaid/lib/urls.ts:20), [`app/auth/confirm/route.ts:14`](/Users/nysa/.t3/projects/unsaid/app/auth/confirm/route.ts:14), [`lib/auth-actions.ts:44,80,92,124`](/Users/nysa/.t3/projects/unsaid/lib/auth-actions.ts:44)
- **Failure / exploit scenario**:
  When `NEXT_PUBLIC_SITE_URL` is unset, `siteOrigin()` builds the origin directly from `x-forwarded-host` (or `host`) and `x-forwarded-proto` without validation:
  ```ts
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const proto = list.get("x-forwarded-proto") ?? ...;
  return `${proto}://${host}`;
  ```
  1. **Host header injection**: Behind a proxy that forwards client-supplied `X-Forwarded-Host`, an attacker can submit `POST` requests to `/signup` or `/forgot-password` with `X-Forwarded-Host: evil.example`, causing `emailRedirectTo` / `redirectTo` passed to Supabase Auth to point to `https://evil.example/auth/confirm?...`. While custom email templates (`confirmation.html` / `recovery.html`) hardcode `{{ .SiteURL }}` and Supabase's Redirect URLs allowlist normally blocks unlisted domains, any permissive wildcard allowlist or default `{{ .ConfirmationURL }}` template would route the token/code off-site. Likewise, `app/auth/confirm/route.ts:14` uses `process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin`, which also reflects `X-Forwarded-Host` / `Host` in the `Location` redirect if `NEXT_PUBLIC_SITE_URL` is unset.
  2. **Uncaught `TypeError` crash**: Because `siteOrigin()` does not validate `${proto}://${host}` with `new URL(...)`, a malformed `x-forwarded-host` or `x-forwarded-proto` causes `new URL("/auth/confirm", await siteOrigin())` in `lib/auth-actions.ts:44` and `80` to throw an unhandled `TypeError: Invalid URL` instead of returning a `FormState` error.
- **Fix**:
  - Require `NEXT_PUBLIC_SITE_URL` when `process.env.NODE_ENV === "production"` (fail explicitly if unset), and use `siteOrigin()` in `app/auth/confirm/route.ts:14` as well.
  - For local/non-production fallback, restrict `proto` to `"http"` or `"https"` and validate `new URL(`${proto}://${host}`).origin` against an explicit host allowlist (e.g. `localhost:3000`, `127.0.0.1:3000`), catching invalid headers cleanly.

---

### 2. [MEDIUM] Single-use auth tokens are consumed on `GET /auth/confirm` (email scanner pre-fetch breakage)

- **Location**: [`app/auth/confirm/route.ts:5-29`](/Users/nysa/.t3/projects/unsaid/app/auth/confirm/route.ts:5), [`supabase/templates/confirmation.html:3`](/Users/nysa/.t3/projects/unsaid/supabase/templates/confirmation.html:3), [`supabase/templates/recovery.html:3`](/Users/nysa/.t3/projects/unsaid/supabase/templates/recovery.html:3)
- **Failure / exploit scenario**:
  `GET /auth/confirm` immediately invokes `db.auth.verifyOtp({ token_hash, type })` or `db.auth.exchangeCodeForSession(code)` during the `GET` request. Corporate and university mail security scanners (e.g., Microsoft Safe Links, Proofpoint, Mimecast) pre-fetch URLs in incoming emails using `GET`, which burns the one-time `token_hash` before the recipient clicks it. When the user opens the link, `verifyOtp` fails and bounces them to `/login?message=expired` or `/forgot-password?message=expired` (and for confirmation links, their account may already be confirmed without an active session). *(Also flagged in `docs/original-app-audit.md` F3.)*
- **Fix**:
  Make `GET /auth/confirm` render an intermediate HTML/page form with a `"Continue"` button that submits via `POST /auth/confirm` (passing `token_hash`, `type`, `code`, and `next` in the form body or hidden inputs), and call `verifyOtp` / `exchangeCodeForSession` only in the `POST` handler.

---

### 3. [MEDIUM] PII regex evasions and unguarded fields (`t.me/+...`, missing platforms, obfuscation, `username`, `assessment_answers`)

- **Location**: [`supabase/migrations/0003_writes.sql:77-84`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0003_writes.sql:77), [`supabase/migrations/0003_writes.sql:11-40`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0003_writes.sql:11), [`supabase/migrations/0003_writes.sql:86-96`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0003_writes.sql:86), [`supabase/migrations/0004_rpc.sql:3-34`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0004_rpc.sql:3), [`lib/content.ts:45`](/Users/nysa/.t3/projects/unsaid/lib/content.ts:45)
- **Failure / exploit scenario**:
  1. **Invite links & common social platforms**: `t.me/+<invite_hash>` (Telegram invite links) is missed because `+` is not in `[a-z\d_@-]+`. Links to `twitter.com/<handle>`, `facebook.com/<handle>`, `fb.com/<user>`, `linkedin.com/in/<user>`, `reddit.com/u/<user>`, `discord.com/invite/<code>`, `signal.me/#p/...`, `whatsapp.com/...`, and `telegram.me/<user>` (without `@`) bypass both client and server checks.
  2. **Zero-width / full-width / separator evasions**: Inserting zero-width characters (`\u200B`, `\u200C`, `\u200D`, `\uFEFF`), full-width digits or `@` (`＠`, `０-９`), newlines (`98765\n43210`), or `/` separators (`987/654/3210`) inside an email, phone number, or handle bypasses `private.check_contact` and `contactInfo`.
  3. **Phone numbers as `profiles.username`**: `profiles.username` permits `^[a-z0-9_]{3,24}$` (`0001_schema.sql:19`), and neither `create_profile` nor `edit_profile` checks `username` with `private.check_contact` or rejects all-digit strings. A user can set their username to `9876543210`, exposing a phone number on `/u/[username]`, replies, and non-anonymous questions.
  4. **Assessment answers**: `submit_assessment` (`0004_rpc.sql:3-34`) does not run `private.check_contact` on `p_answers`, even though [`components/space/assessment-runner.tsx:116`](/Users/nysa/.t3/projects/unsaid/components/space/assessment-runner.tsx:116) tells applicants not to include contact details (and `admin_assessment_queue` displays answers alongside `@username` to admins).
- **Fix**:
  - In `private.check_contact` and `lib/content.ts:45`, add `+` to the social-path character class (`[a-z\d_+@-]+`), expand the platform list (`twitter.com`, `facebook.com`, `fb.com`, `linkedin.com`, `reddit.com`, `discord.com`, `signal.me`, `whatsapp.com`, `telegram.me`), and normalize/strip zero-width characters (`[\u200B-\u200D\uFEFF]`) and full-width ASCII before matching.
  - Reject 10+ digit phone-number usernames in `create_profile`/`edit_profile`/`normalize_username` (or run `private.check_contact(username)`).
  - Run `private.check_contact` on each element of `p_answers` in `submit_assessment` if contact details should be rejected there too.

---

### 4. [MEDIUM] Unhandled query errors in `QuestionPage` silently render 404 or wrong reply-gate UI

- **Location**: [`app/space/(app)/questions/[id]/page.tsx:37-41`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/questions/[id]/page.tsx:37), [`app/space/(app)/questions/[id]/page.tsx:60-67`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/questions/[id]/page.tsx:60)
- **Failure / exploit scenario**:
  1. Lines 37 and 40 destructure only `data` (`browsed` and `own`) and discard `error`. If either query fails due to a transient Supabase/PostgREST error, both `browsed` and `own` are `null`, so line 41 invokes `notFound()`, presenting a misleading 404 page instead of throwing to `RouteError` (which offers "Try again").
  2. Line 67 checks `if (perspectives.error)` but ignores `attempt.error` from line 64. If the `assessment_attempts` query fails while `browse_questions` and `question_perspectives` succeed, `attempt.data` is `null` and `ReplyGate` tells an already-assessed or `not_qualified` user `"Want to share a perspective? Become a replier..."` instead of surfacing an error.
- **Fix**:
  Check and throw on `browseError`, `ownError`, and `attempt.error` so transient failures route to `app/space/(app)/error.tsx` for retry.

---

### 5. [MEDIUM] Unhandled `URIError` and ignored `perspectives.error` on `/u/[username]`

- **Location**: [`app/u/[username]/page.tsx:25,33,40,50`](/Users/nysa/.t3/projects/unsaid/app/u/[username]/page.tsx:25)
- **Failure / exploit scenario**:
  1. `decodeURIComponent(raw)` is called without `try/catch` in `loadPublicProfile` (line 25), `generateMetadata` (line 40), and `PublicProfilePage` (line 50). Requesting a malformed percent-encoded URL such as `/u/%E0%A4%A` or `/u/%zz` throws an uncaught `URIError: URI malformed`, crashing into the error boundary (HTTP 500) instead of returning `notFound()`.
  2. Line 33 checks `if (profile.error) return { status: "unavailable" }` but ignores `perspectives.error` from line 31. If `public_perspectives` fails while `public_profiles` succeeds, the page silently renders `"Nothing shared publicly yet"`.
- **Fix**:
  Wrap `decodeURIComponent` in a helper that returns `null` on `URIError` (calling `notFound()` in the page and falling back safely in `generateMetadata`), and check `if (profile.error || perspectives.error) return { status: "unavailable" as const };`.

---

### 6. [LOW] `public_profiles` allows unauthenticated enumeration of all usernames (including pure askers & admins)

- **Location**: [`supabase/migrations/0002_read_access.sql:22-33,108`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0002_read_access.sql:22), [`supabase/migrations/0004_rpc.sql:44-50`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0004_rpc.sql:44)
- **Failure / exploit scenario**:
  `public_profiles` is granted `SELECT` to `anon` and `authenticated` without filtering out users who only ask questions or are admins. Anyone with the public `anon`/publishable key can query `/rest/v1/public_profiles?select=username,bio,domains` to enumerate every registered username and bio on the platform. This does **not** link any user to any anonymous question (`author_id` is never exposed), and is documented in `CONTRACT.md:70` and `docs/original-app-audit.md:59`, but it exposes non-replier accounts to scraping unnecessarily.
- **Fix**:
  If pure askers should not appear in public directory queries, restrict `public_profiles` to users with `wants_to_help = true` or at least one assessment attempt / public perspective (keeping `username_available()` checking `public.profiles` independently).

---

### 7. [LOW] `proxy.ts` drops refreshed/cleared auth cookies on unauthenticated redirect

- **Location**: [`proxy.ts:21-28,38-47`](/Users/nysa/.t3/projects/unsaid/proxy.ts:21)
- **Failure / exploit scenario**:
  If `supabase.auth.getClaims()` invokes `cookies.setAll(...)` (e.g., to clear expired/invalid `sb-*` auth cookies) and `proxy` subsequently takes the unauthenticated `GET /space*` redirect branch at lines 38-47, it returns a newly created `NextResponse.redirect(login)` without copying cookies from `response.cookies`. The cookie updates/deletions are lost, leaving invalid cookies in the browser.
- **Fix**:
  Copy `response.cookies.getAll()` onto `redirect.cookies` before returning `redirect` (e.g. `response.cookies.getAll().forEach((c) => redirect.cookies.set(c))`).

---

### 8. [LOW] Misleading signup confirmation message on `user_already_exists` / obfuscated duplicate email

- **Location**: [`lib/auth-actions.ts:98,110-111`](/Users/nysa/.t3/projects/unsaid/lib/auth-actions.ts:98), [`components/auth/auth-forms.tsx:142-155`](/Users/nysa/.t3/projects/unsaid/components/auth/auth-forms.tsx:142)
- **Failure / exploit scenario**:
  When `error.code === "user_already_exists"` is returned (line 98), `authenticate` returns `{ notice: "Check your inbox for an account confirmation link. If you already have an account, sign in." }`. In `SignupForm`, any truthy `state.notice` renders `SentPanel` appending `"We sent it to {email}. Your username {username} is saved for you."`, which contradicts the notice and tells the user their new username is reserved when no profile was created. *(The exact `identities: []` / `user_already_exists` behavior against a live Supabase Auth project is unconfirmed.)*
- **Fix**:
  Return a distinct flag (or include the complete message in `state.notice` from the server action) so `SignupForm` does not append `"Your username … is saved for you."` when `user_already_exists` (or `data.user?.identities?.length === 0`) occurs.

---

### 9. [LOW] Minor correctness & UI consistency bugs (`BrowsePage`, non-anonymous avatars, `admin.ts`, `InboxPage`)

- **Location & Details**:
  1. [`app/space/(app)/page.tsx:71-105`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/page.tsx:71): When `page > 1` has no questions, both the `"It's quiet right now"` `EmptyState` (prompting `"Ask a question"`) and the `"That page is empty"` `Callout` render together. Render a single out-of-range `EmptyState` matching `HelpPage` (`app/space/(app)/help/page.tsx:89-97`).
  2. [`supabase/migrations/0002_read_access.sql:51-54`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0002_read_access.sql:51), [`components/space/question-card.tsx:48`](/Users/nysa/.t3/projects/unsaid/components/space/question-card.tsx:48), [`app/space/(app)/questions/[id]/page.tsx:116`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/questions/[id]/page.tsx:116): For questions posted with `is_anonymous = false`, `browse_questions` does not expose `author_avatar_seed`, so `QuestionCard` and `QuestionPage` pass only `username` to `<Avatar>`, rendering a different glyph than the user's chosen `avatar_seed` on their profile and replies. Fix: expose `case when not q.is_anonymous then u.avatar_seed end as author_avatar_seed` in `browse_questions` and pass `seed`.
  3. [`lib/actions/admin.ts:19,31`](/Users/nysa/.t3/projects/unsaid/lib/actions/admin.ts:19): `moderateItem` and `reviewAssessment` return `SESSION_ENDED` (`"Your session has ended. Please log in again."`) when called directly by a signed-in non-admin, instead of `"Only admins can do that."`. (Authorization itself is still enforced both in `adminViewer()` and in `private.require_admin()`.)
  4. [`app/space/(app)/inbox/page.tsx:58`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/inbox/page.tsx:58): In `content_removed`, `const what = question ? "question" : "perspective"` falls back to `"perspective"` if `row.question_id` is non-null but `questionById.get(...)` missed; check `row.question_id ? "question" : "perspective"`.

---

## Ranked Summary

1. **[HIGH]** Untrusted `X-Forwarded-Host` / `Host` headers in `siteOrigin()` and `/auth/confirm` when `NEXT_PUBLIC_SITE_URL` is unset ([`lib/urls.ts:20-27`](/Users/nysa/.t3/projects/unsaid/lib/urls.ts:20), [`app/auth/confirm/route.ts:14`](/Users/nysa/.t3/projects/unsaid/app/auth/confirm/route.ts:14)).
2. **[MEDIUM]** One-time auth tokens consumed on `GET /auth/confirm` by email scanners ([`app/auth/confirm/route.ts:5-29`](/Users/nysa/.t3/projects/unsaid/app/auth/confirm/route.ts:5)).
3. **[MEDIUM]** PII regex gaps (`t.me/+...`, missing social domains, invisible/full-width chars) and unguarded `profiles.username` / `submit_assessment` answers ([`0003_writes.sql:77-84`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0003_writes.sql:77), [`lib/content.ts:45`](/Users/nysa/.t3/projects/unsaid/lib/content.ts:45), [`0004_rpc.sql:3-34`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0004_rpc.sql:3)).
4. **[MEDIUM]** Unhandled query errors in `QuestionPage` silently turn DB failures into 404 or misleading reply-gate UI ([`app/space/(app)/questions/[id]/page.tsx:37-41,60-67`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/questions/[id]/page.tsx:37)).
5. **[MEDIUM]** Unhandled `URIError` on malformed `/u/[username]` URLs and ignored `perspectives.error` ([`app/u/[username]/page.tsx:25,33,40,50`](/Users/nysa/.t3/projects/unsaid/app/u/[username]/page.tsx:25)).
6. **[LOW]** `public_profiles` exposes all registered usernames (including pure askers and admins) to `anon` ([`0002_read_access.sql:22-33`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0002_read_access.sql:22)).
7. **[LOW]** `proxy.ts` drops refreshed/cleared cookies on unauthenticated redirect ([`proxy.ts:38-47`](/Users/nysa/.t3/projects/unsaid/proxy.ts:38)).
8. **[LOW]** Misleading confirmation UI copy on `user_already_exists` / obfuscated duplicate signup ([`lib/auth-actions.ts:98`](/Users/nysa/.t3/projects/unsaid/lib/auth-actions.ts:98), [`components/auth/auth-forms.tsx:142-155`](/Users/nysa/.t3/projects/unsaid/components/auth/auth-forms.tsx:142)).
9. **[LOW]** Minor UI/copy bugs: `BrowsePage` double empty/page callout ([`app/space/(app)/page.tsx:71-105`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/page.tsx:71)), non-anonymous question missing `avatar_seed` ([`0002_read_access.sql:51-54`](/Users/nysa/.t3/projects/unsaid/supabase/migrations/0002_read_access.sql:51)), non-admin error copy ([`lib/actions/admin.ts:19,31`](/Users/nysa/.t3/projects/unsaid/lib/actions/admin.ts:19)), and `InboxPage` `content_removed` fallback ([`app/space/(app)/inbox/page.tsx:58`](/Users/nysa/.t3/projects/unsaid/app/space/(app)/inbox/page.tsx:58)).
