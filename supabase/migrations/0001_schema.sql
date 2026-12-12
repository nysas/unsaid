create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
revoke create on schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated;

create type public.support_domain as enum (
  'relationships', 'family', 'education', 'career', 'technology', 'money', 'lifestyle', 'growth'
);
create type public.theme as enum ('orbit', 'meadow', 'bloom', 'tide');
create type public.asker_preference as enum ('any', 'lived', 'trusted', 'mixed');
create type public.item_status as enum ('open', 'hidden', 'removed');
create type public.assessment_status as enum ('pending', 'qualified', 'not_qualified');
create type public.notification_kind as enum (
  'new_perspective', 'feedback_received', 'content_removed', 'assessment_reviewed'
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text collate "C" not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  -- Seed for the generated avatar mark. Starts as the signup username and
  -- is chosen independently afterwards, so renaming keeps the same mark.
  avatar_seed text collate "C" not null check (avatar_seed ~ '^[a-z0-9_]{1,40}$'),
  bio text not null default '' check (length(bio) <= 500),
  wants_to_ask boolean not null default false,
  wants_to_help boolean not null default false,
  onboarded boolean not null default false,
  theme public.theme not null default 'orbit',
  -- Moderation and assessment-review notices are always delivered.
  notify_perspectives boolean not null default true,
  notify_feedback boolean not null default true,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  domain public.support_domain not null,
  position smallint not null check (position between 1 and 5),
  prompt text not null,
  unique (domain, position)
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  domain public.support_domain not null,
  status public.assessment_status not null default 'pending',
  reviewer_note text check (length(reviewer_note) <= 500),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (user_id, domain)
);
create index pending_reviews on public.assessment_attempts(created_at) where status = 'pending';

create table public.assessment_answers (
  attempt_id uuid not null references public.assessment_attempts on delete cascade,
  question_id uuid not null references public.assessment_questions,
  answer text not null check (length(btrim(answer, E' \t\n\r\f\013')) >= 10 and length(answer) <= 2000),
  primary key (attempt_id, question_id)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  domain public.support_domain not null,
  body text not null check (length(btrim(body, E' \t\n\r\f\013')) >= 10 and length(body) <= 4000),
  hoped_for text check (length(hoped_for) <= 500),
  preference public.asker_preference not null default 'any',
  -- Askers are anonymous unless they choose to show their username on this question.
  is_anonymous boolean not null default true,
  status public.item_status not null default 'open',
  report_count integer not null default 0 check (report_count >= 0),
  created_at timestamptz not null default clock_timestamp()
);
create index questions_by_author on public.questions(author_id, created_at desc);
create index open_questions on public.questions(domain, created_at) where status = 'open';

create table public.perspectives (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions on delete cascade,
  replier_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (length(btrim(body, E' \t\n\r\f\013')) >= 10 and length(body) <= 4000),
  is_public boolean not null default false,
  status public.item_status not null default 'open',
  report_count integer not null default 0 check (report_count >= 0),
  helpful_count integer not null default 0 check (helpful_count >= 0),
  created_at timestamptz not null default clock_timestamp(),
  unique (question_id, replier_id)
);
create index perspectives_by_replier on public.perspectives(replier_id, created_at desc);

-- Any signed-in non-author may mark a perspective helpful (or not) once.
-- Rating, tags and thank_you are reserved for the person who asked.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  perspective_id uuid not null references public.perspectives on delete cascade,
  rater_id uuid not null default auth.uid() references public.profiles on delete cascade,
  helpful boolean not null,
  rating smallint check (rating between 1 and 5),
  tags text[] not null default '{}',
  thank_you text check (length(thank_you) <= 500),
  created_at timestamptz not null default clock_timestamp(),
  check (cardinality(tags) <= 4 and tags <@ array[
    'Made me feel heard', 'Gave me a fresh perspective',
    'Shared a relatable experience', 'Helped me find a next step'
  ]),
  unique (perspective_id, rater_id)
);
create index feedback_by_rater on public.feedback(rater_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  question_id uuid references public.questions on delete cascade,
  perspective_id uuid references public.perspectives on delete cascade,
  reason text not null check (reason in (
    'Identifying information', 'Harassment or abuse', 'Someone may be in danger', 'Spam', 'Other'
  )),
  created_at timestamptz not null default clock_timestamp(),
  resolved_at timestamptz,
  check (num_nonnulls(question_id, perspective_id) = 1),
  unique (question_id, reporter_id),
  unique (perspective_id, reporter_id)
);
create index reports_by_reporter on public.reports(reporter_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind public.notification_kind not null,
  question_id uuid references public.questions on delete cascade,
  perspective_id uuid references public.perspectives on delete cascade,
  attempt_id uuid references public.assessment_attempts on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_by_user on public.notifications(user_id, created_at desc);

-- Supabase may grant broad privileges to new objects in public.
do $$
declare
  rel text;
begin
  foreach rel in array array['profiles', 'questions', 'perspectives', 'assessment_questions',
    'assessment_attempts', 'assessment_answers', 'feedback', 'reports', 'notifications']
  loop
    execute format('alter table public.%I enable row level security', rel);
    execute format('revoke all on public.%I from public, anon, authenticated', rel);
  end loop;
end;
$$;
