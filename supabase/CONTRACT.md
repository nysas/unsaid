# Unsaid database contract

Use the user's Supabase session. Only `public_profiles`, `public_perspectives` and `username_available()` accept `anon`. All IDs are UUID strings, timestamps are ISO strings, and `?` marks nullable values. Enums and string choices match [content.ts](../lib/content.ts). Do not pass owner IDs, counts, review state or timestamps on insert. Database defaults and triggers set them. See [database.types.ts](../lib/database.types.ts) for complete row types.

**Identity rule.** Repliers are attributed: anyone signed in sees the replier's username, avatar seed, Qualified badge and reputation next to each reply. Askers are anonymous: no view exposes an asker's ID, and a username appears only on a question the asker posted with `is_anonymous = false`.

## Signup and usernames

Send `options.data.username` to `auth.signUp`. It is lowercased and must match `[a-z0-9_]{3,24}`. Call `username_available(p_username)` first. The same name always gets the same answer from that RPC, the signup hook and the trigger.

- **No username, or a blank one.** The user gets a random `quiet_xxxxxxxx` alias. This happens for dashboard-created users and similar cases.
- **A username that is supplied but invalid or taken.** Signup is rejected. Nobody is silently given a different name.

What `signUp` returns with supabase-js 2.120 (auth-js sends `X-Supabase-Api-Version: 2024-01-01`):

| Case | `error` returned by `signUp` |
|---|---|
| Hook on, name taken | `AuthApiError`, `status` 409, `message` `"USERNAME_TAKEN"`, `code` `"unknown"` |
| Hook on, name invalid | `AuthApiError`, `status` 422, `message` `"USERNAME_INVALID"`, `code` `"unknown"` |
| Hook off, or two signups race for one name and the trigger catches it | `AuthRetryableFetchError`, `status` 500, `message` `"Database error saving new user"`, no `code`. Auth hides the trigger's `USERNAME_TAKEN` / `USERNAME_INVALID` text and only writes it to the Auth logs. auth-js treats every 5xx as retryable. |

Recognise the first two by `error.message`. For the 500, call `username_available` again. If it returns false, show "taken". Otherwise show a generic failure. Do not map every "database error" to "taken".

The 409/422 behaviour comes from the Supabase Auth source (`hookserrors.Check` turns `{error:{http_code,message}}` into an HTTP error with code `unknown`) and from `@supabase/auth-js/dist/module/lib/fetch.js`. The local tests cover the hook function and the trigger, but **not a live Auth server**. Try one taken name against the new project after enabling the hook.

## Authenticated tables

Each table supports SELECT on the rows described below. Writes are limited to the operations listed. Clients cannot DELETE directly. Use the delete RPCs instead.

- `profiles` — own row only.
  - UPDATE: username (normalised as above, 23505 if taken), avatar_seed (`[a-z0-9_]{1,40}`, stored lowercase; starts as the signup username and stays the same after a rename), bio (≤500), wants_to_ask, wants_to_help, onboarded, theme, notify_perspectives, notify_feedback.
  - Both notification switches default on. There is no switch for removal or assessment-review notices: they are always delivered, so show them in settings as locked on.
  - Only a database operator can assign is_admin.
- `questions` — own rows, including moderated ones (`status` shows open, hidden or removed).
  - INSERT: domain and body (10–4000), plus optional hoped_for (≤500), preference (default any) and is_anonymous (default true).
- `perspectives` — own replies.
  - INSERT: question_id and body (10–4000), plus optional is_public (default false).
  - UPDATE: is_public only. This only controls whether the reply is listed on the replier's public profile. Replies are attributed on the question page either way.
  - One reply per question per helper.
- `feedback` — feedback you gave yourself (id, perspective_id, rater_id = you, helpful, rating?, tags, thank_you?, created_at).
  - INSERT perspective_id and helpful. Anyone signed in except the replier can do this, once per reply.
  - Only the asker may also send rating (1–5, optional), tags (distinct feedbackTags, ≤4) and thank_you (≤500).
  - Use `received_feedback` for feedback on your own replies.
- `reports` — own reports.
  - INSERT exactly one of question_id or perspective_id, plus reason (reportReasons).
  - You can report any open question or open reply by someone else. One report per item per reporter.
  - Three unresolved reports hide the item.
- `assessment_questions` — all prompts (id, domain, position, prompt). Sort by position within a domain.
- `assessment_attempts` — own rows, read-only. Includes status and the reviewer_note left by the admin.
- `assessment_answers` — own rows, read-only.
- `notifications` — own rows (id, user_id, kind, question_id?, perspective_id?, attempt_id?, created_at, read_at?).
  - Kinds are new_perspective, feedback_received, content_removed and assessment_reviewed.
  - UPDATE read_at with an ISO timestamp to mark a row read.

## Read-only views

- `browse_questions` (authenticated) — every open question, for any signed-in user, including people who never took an assessment.
  - Columns: id, domain, body, hoped_for?, preference, is_anonymous, author_username? (only when not anonymous), created_at, answer_count, is_mine, has_replied, can_reply.
  - Hidden and removed questions never appear.
  - Feed: `.select('*').eq('domain', d).eq('is_mine', false).order('created_at', {ascending:false}).order('id', {ascending:false}).range(from, to)`.
  - Single question: `.eq('id', id).maybeSingle()`. The author of a hidden or removed question reads it from `questions` instead.
- `question_perspectives` (authenticated) — open replies to open questions.
  - Columns: id, question_id, domain, body, created_at, helpful_count, username, avatar_seed, is_qualified (qualified in this question's domain), qualified_domains, replier_avg_rating?, replier_helpfulness_pct?, replier_rating_count, replier_helpful_count, is_mine, on_my_question, my_helpful? (your own mark, if any).
  - Filter by question_id.
- `received_feedback` (authenticated) — feedback on your own replies, without the rater's identity.
  - Columns: id, perspective_id, helpful, rating?, tags, thank_you?, created_at, from_asker.
- `my_reputation` (authenticated) — avg_rating?, helpfulness_pct?, rating_count, helpful_count, kind_notes (newest first).
  - Only active replies to open questions count.
  - Ratings and notes come from askers. helpful_count and helpfulness_pct include every mark.
- `public_profiles` (anon or authenticated) — username, avatar_seed, bio, domains (assessed and not "not qualified"), qualified_domains, perspective_count, avg_rating?, helpfulness_pct?, rating_count, helpful_count.
  - Filter by lowercase username.
- `public_perspectives` (anon or authenticated) — id, username, domain, body, created_at, helpful_count.
  - Only replies whose replier chose `is_public` and that are active on open questions.
  - No question text or question ID.

## RPCs

Pass named arguments to `.rpc()`. List results return arrays, and void mutations return null.

- `username_available(p_username)` (anon or authenticated) → boolean. False when the name is invalid or taken (case-insensitive).
- `help_feed()` (authenticated) → `browse_questions` rows where can_reply is true, fewest replies first, oldest first on ties.
  - can_reply is true when the question is not yours and you haven't replied.
  - You also need an attempt in the domain that is not "not qualified".
  - For `trusted` questions you must also be qualified in the domain or have three helpful marks.
- `submit_assessment(p_domain, p_answers text[])` (authenticated) → attempt UUID. Supply five 10–2000 character answers in position order.
  - If the domain's attempt was reviewed "not qualified", this retakes it: the same attempt UUID is reused, the answers are replaced, and the attempt goes back to pending with the note cleared. Pending lets you reply again.
  - Raises ALREADY_ASSESSED when the attempt is pending or qualified.
- `delete_question(p_question_id)` / `delete_perspective(p_perspective_id)` (authenticated) → void. Deletes your own item in any status.
  - Deleting a question also deletes its replies (including other people's), their feedback, reports and notifications.
  - Deleting a reply also deletes its feedback, reports and notifications.
  - Feeds, profiles and reputation update immediately.
  - Rate-limit history is kept.
  - Raises ITEM_UNAVAILABLE if the item doesn't exist or isn't yours.
- `delete_account()` (authenticated) → void. Permanently deletes the caller from Auth and cascades their content. Sign out locally afterwards.
- `admin_stats()` (admin) → one row with user_count, question_count, perspective_count, qualified_repliers, pending_assessments, unresolved_reports, hidden_items.
- `admin_report_queue()` (admin) → rows of item_type (question or perspective), item_id, body, status, report_count, reasons (text[]), last_report_at?. last_report_at is null if every reporter deleted their account.
- `admin_moderate(p_item_type, p_item_id, p_action)` (admin) → void.
  - Use question or perspective, and restore or remove.
  - Resolves outstanding reports and resets the count.
  - Removal always notifies the author.
- `admin_assessment_queue(p_status default 'pending')` (admin) → rows of attempt_id, username, domain, status, reviewer_note?, created_at, reviewed_at?, prompts (text[]) and answers (text[]), with prompts and answers in matching order.
- `admin_review_assessment(p_attempt_id, p_status, p_note default null)` (admin) → void.
  - Sets any attempt to qualified, not_qualified or pending, including one that was already reviewed.
  - p_note (≤500) is shown to the applicant. Null or blank clears it.
  - Pending undoes a review.
  - Moving to qualified or not_qualified always notifies the applicant.

## Errors

PostgREST returns SQLSTATE P0001 with the message as the code. Map them as follows:

- PII_DETECTED: contact details in a post, hoped_for, bio or thank_you.
- RATE_LIMITED: more than 5 questions, 20 replies or 20 reports in a rolling hour.
- SELF_REPLY: replying to your own question.
- ASSESSMENT_REQUIRED: no attempt in the domain.
- NOT_QUALIFIED: the domain's attempt was reviewed "not qualified" (retake to reopen).
- TRUST_REQUIRED: the question asks for trusted repliers.
- ITEM_UNAVAILABLE: the item is missing, not open, or not yours to delete.
- FEEDBACK_FORBIDDEN: your own reply, or detail fields sent by someone other than the asker.
- INVALID_ANSWERS, ALREADY_ASSESSED, ADMIN_REQUIRED, INVALID_MODERATION, INVALID_REVIEW and AUTH_REQUIRED: other rejected actions.

Other SQLSTATEs:

- 23505: duplicate username, reply, feedback or report.
- 23514: invalid length or choice, including INVALID_TAGS for repeated tags.
- 22P02: invalid enum or UUID.
- 23502: missing required field.
- 42501: permission denied.

RLS can also return zero rows. For signup errors, see "Signup and usernames".

## Supabase project setup

Create a fresh project. Nothing needs to be migrated from the old app. Use `supabase link --project-ref <ref>` and then `supabase db push`, or run `supabase/migrations/0001…0005` in order in the SQL editor.

**Authentication → URL Configuration**

- Site URL: the production origin with no path, e.g. `https://unsaid.example`. The email templates build links from it.
- Redirect URLs: `https://unsaid.example/auth/confirm**` and `http://localhost:3000/auth/confirm**`. For Vercel previews, add `https://*-<team>.vercel.app/auth/confirm**`.
  - The app sends `emailRedirectTo = <origin>/auth/confirm?next=…`, so the entries need the `**` suffix to match the query string.
  - The templates below link from the Site URL. These entries only matter when a template still uses `{{ .ConfirmationURL }}`.

**Authentication → Providers → Email**

- Confirm email: on.
- Secure email change: on.
- Secure password change: on. The app must handle `reauthentication_needed`.
- Minimum password length: 8.

**Authentication → Hooks → Before User Created**

- Choose Postgres, schema `public`, function `before_user_created`.
- The migration already grants `supabase_auth_admin` execute on the function and usage on `public`.
- Without the hook, taken or invalid usernames still fail, but only as the generic 500 described above.

**Authentication → Email Templates.** The repo copies are `supabase/templates/*.html`, which `config.toml` uses locally. Replace the link in each hosted template:

- Confirm signup:
  ```html
  <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/space">Confirm my email</a>
  ```
- Reset password:
  ```html
  <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Choose a new password</a>
  ```

How these links behave:

- `/auth/confirm` accepts `token_hash` with `type` set to `email`, `signup` or `recovery`. It calls `verifyOtp`, then redirects to `next`, which must be a same-origin path (`safeNext`). Recovery defaults to `/reset-password`.
- These links work in any browser or device, unlike the default PKCE `?code=` links, which need the verifier cookie from the browser that started the flow.
- `next` is fixed in the template. `{{ .RedirectTo }}` holds the full `emailRedirectTo` URL, not a path, and `safeNext` would reject it.
- Leave "Change email address" and "Magic link" as they are, or point them at `/auth/confirm` once the route accepts `type=email_change`.

**SMTP (Authentication → SMTP Settings).** Use a custom provider before inviting real users, e.g. Resend, Postmark or Amazon SES.

- The built-in sender is only meant for testing and is heavily rate-limited. Signups and resets silently stop arriving after a handful.
- Use a sender on your own domain with SPF, DKIM and DMARC set up.
- Then raise the email rate limit under Authentication → Rate Limits.

**First admin.** Sign up through the app and confirm the email. Then run this in the SQL editor:

```sql
update public.profiles set is_admin = true where username = 'your_username';
```

`is_admin` cannot be changed through the API. Add or remove further admins the same way.

## Changes since v1

- **Browse:** new `browse_questions`, open to every signed-in user, with domain filter and pagination. It replaces `anonymous_questions`.
- **Reply visibility and attribution:** `question_perspectives` replaces `received_perspectives`. Anyone signed in can read open replies to open questions, with the replier's username, avatar_seed, Qualified badge and reputation.
- **Help feed:** `help_feed()` now returns `browse_questions` rows.
- **Asker anonymity:** `questions.is_anonymous` (default true) restores the original per-question choice to show the asker's username.
- **Avatar mark:** `profiles.avatar_seed` restores the original choice of mark. It is exposed on public profiles and replies.
- **Deleting content:** `delete_question()` and `delete_perspective()` added, with the cascades described above.
- **Feedback:** one row per rater (`id`, `rater_id`, unique per reply and rater).
  - Anyone signed in except the replier can mark a reply helpful, or not helpful, once.
  - rating is optional and, with tags and thank_you, asker-only.
  - `perspectives.helpful_count` counts every helpful mark (it was 0/1).
  - `feedback` SELECT now returns only rows you gave. Received feedback moved to `received_feedback`.
  - `feedback_received` notifications fire only for helpful marks, from anyone, subject to `notify_feedback`. This matches the original app.
- **Assessments:**
  - A "not qualified" review blocks replying in that domain (NOT_QUALIFIED) and removes it from `public_profiles.domains`.
  - `submit_assessment` retakes a not-qualified attempt and sets it back to pending.
  - `assessment_attempts.reviewer_note` added.
- **Admin:**
  - `admin_assessment_queue(p_status)` adds username, status, note and reviewed_at.
  - `admin_review_assessment(…, p_note)` can re-review any attempt.
  - `admin_stats.qualified_repliers` added.
- **Notifications:** `content_removed` and `assessment_reviewed` are always delivered. `profiles.notify_moderation` and `notify_assessments` were removed.
- **Usernames:**
  - New `username_available()` RPC.
  - A supplied username that is taken or invalid now fails signup with `USERNAME_TAKEN` / `USERNAME_INVALID` instead of silently becoming `quiet_…`.
  - New `before_user_created` Auth hook.
- **Reports:** you can report any open item by someone else, not only items you could reply to or that were public.
- **Public profiles:** `public_profiles` adds avatar_seed and perspective_count.

## Local verification

Run `bash supabase/tests/local.sh` with Node and PostgreSQL binaries available. The script:

1. Creates a disposable socket-only cluster and stubs Auth, including the `supabase_auth_admin` role.
2. Runs every migration and SQL test.
3. Exercises concurrent question inserts and concurrent signups for the same username.
4. Shuts down and removes the cluster.

To verify client inference, run `node_modules/.bin/tsc --ignoreConfig --noEmit --strict --skipLibCheck --target es2020 --module esnext --moduleResolution bundler supabase/tests/client.types.ts`.
