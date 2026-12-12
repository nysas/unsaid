-- Same normalisation as the profile check: case-insensitive, stored
-- lowercase, no trimming. Returns null when the name is not valid.
create function private.normalize_username(value text) returns text
language sql immutable set search_path = '' as $$
  select v from (select lower(value collate "C") as v) n where v ~ '^[a-z0-9_]{3,24}$'
$$;

-- A username supplied at signup is honoured exactly or the signup fails, so
-- nobody is told a name is theirs when it isn't. Only a signup without a
-- username (e.g. created from the dashboard) receives a quiet_ alias.
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  supplied jsonb := new.raw_user_meta_data -> 'username';
  candidate text;
begin
  if supplied is not null and supplied <> 'null'::jsonb
     and not (jsonb_typeof(supplied) = 'string' and btrim(supplied #>> '{}') = '') then
    if jsonb_typeof(supplied) = 'string' then
      candidate := private.normalize_username(supplied #>> '{}');
    end if;
    if candidate is null then
      raise exception 'USERNAME_INVALID' using errcode = '22023';
    end if;
    insert into public.profiles(id, username, avatar_seed) values (new.id, candidate, candidate)
    on conflict (username) do nothing;
    if not found then
      raise exception 'USERNAME_TAKEN' using errcode = '23505';
    end if;
    return new;
  end if;
  loop
    candidate := 'quiet_' || left(gen_random_uuid()::text, 8);
    insert into public.profiles(id, username, avatar_seed) values (new.id, candidate, candidate)
    on conflict (username) do nothing;
    exit when found;
  end loop;
  return new;
end;
$$;

create trigger create_profile after insert on auth.users
for each row execute function private.create_profile();

-- Supabase Auth "Before User Created" hook (enable it under Authentication >
-- Hooks). Auth reports trigger exceptions only as a generic 500, so this hook
-- rejects bad usernames first with a message the client can recognise. The
-- trigger above stays as the safety net for races and for when the hook is off.
create function public.before_user_created(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  supplied jsonb := coalesce(event -> 'user' -> 'user_metadata', event -> 'user' -> 'raw_user_meta_data') -> 'username';
  candidate text;
begin
  if supplied is null or supplied = 'null'::jsonb
     or (jsonb_typeof(supplied) = 'string' and btrim(supplied #>> '{}') = '') then
    return '{}';
  end if;
  if jsonb_typeof(supplied) = 'string' then
    candidate := private.normalize_username(supplied #>> '{}');
  end if;
  if candidate is null then
    return '{"error": {"http_code": 422, "message": "USERNAME_INVALID"}}';
  end if;
  if exists (select from public.profiles where username = candidate) then
    return '{"error": {"http_code": 409, "message": "USERNAME_TAKEN"}}';
  end if;
  return '{}';
end;
$$;
revoke all on function public.before_user_created(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.before_user_created(jsonb) to supabase_auth_admin;

-- PostgreSQL's \m is the start-of-word boundary. C collation gives the
-- ASCII character classes used by contactInfo in lib/content.ts.
create function private.check_contact(value text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if value collate "C" ~* $re$[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\w@])@[a-z\d_][\w.]{1,29}|(?:\+?[0-9][ .()\t-]*){9,15}[0-9]|\m(?:instagram\.com|tiktok\.com|t\.me|wa\.me|snapchat\.com|discord\.gg|x\.com)/[a-z\d_@-]+$re$ then
    raise exception 'PII_DETECTED';
  end if;
end;
$$;

create function private.edit_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.username := lower(new.username collate "C");
  new.avatar_seed := lower(new.avatar_seed collate "C");
  perform private.check_contact(new.bio);
  return new;
end;
$$;
create trigger edit_profile before update of username, avatar_seed, bio on public.profiles
for each row execute function private.edit_profile();

-- Retain just the timestamps needed for each user's rolling window, even
-- when a question's deletion cascades into reports and perspectives.
create table private.activity (
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null,
  happened_at timestamptz not null
);
alter table private.activity enable row level security;
revoke all on private.activity from public, anon, authenticated;
create index activity_window on private.activity(user_id, kind, happened_at);

create function private.rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  max_count integer := case tg_table_name when 'questions' then 5 else 20 end;
  event_time timestamptz;
begin
  if actor is null then raise exception 'AUTH_REQUIRED'; end if;
  -- Serialize concurrent submissions by the same actor, including bulk inserts.
  perform pg_advisory_xact_lock(hashtextextended(actor::text || tg_table_name, 0));
  event_time := clock_timestamp();
  delete from private.activity
    where user_id = actor and kind = tg_table_name and happened_at <= event_time - interval '1 hour';
  if (select count(*) from private.activity where user_id = actor and kind = tg_table_name) >= max_count then
    raise exception 'RATE_LIMITED';
  end if;
  insert into private.activity values (actor, tg_table_name, event_time);
  return new;
end;
$$;

create trigger limit_questions after insert on public.questions
for each row execute function private.rate_limit();
create trigger limit_perspectives after insert on public.perspectives
for each row execute function private.rate_limit();
create trigger limit_reports after insert on public.reports
for each row execute function private.rate_limit();

create function private.check_post() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  q public.questions;
  attempt public.assessment_status;
begin
  perform private.check_contact(new.body);
  if tg_table_name = 'questions' then
    perform private.check_contact(new.hoped_for);
    return new;
  end if;

  -- Keep in step with browse_questions.can_reply.
  select * into q from public.questions where id = new.question_id and status = 'open' for share;
  if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
  if q.author_id = auth.uid() then raise exception 'SELF_REPLY'; end if;
  select status into attempt from public.assessment_attempts
    where user_id = auth.uid() and domain = q.domain;
  if not found then raise exception 'ASSESSMENT_REQUIRED'; end if;
  if attempt = 'not_qualified' then raise exception 'NOT_QUALIFIED'; end if;
  if q.preference = 'trusted' and attempt <> 'qualified' and coalesce((
       select helpful_count from private.reputation where replier_id = auth.uid()), 0) < 3 then
    raise exception 'TRUST_REQUIRED';
  end if;
  return new;
end;
$$;
create trigger check_question before insert or update of body, hoped_for on public.questions
for each row execute function private.check_post();
create trigger check_perspective before insert or update of body on public.perspectives
for each row execute function private.check_post();

-- Anyone but the replier may mark a reply helpful once. Only the asker may
-- add a rating, tags or a thank-you note.
create function private.check_feedback() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  replier uuid;
  asker uuid;
begin
  perform private.check_contact(new.thank_you);
  if cardinality(new.tags) <> (select count(distinct t) from unnest(new.tags) t)
     or array_ndims(new.tags) > 1 then
    raise exception 'INVALID_TAGS' using errcode = '23514';
  end if;
  select p.replier_id, q.author_id into replier, asker
    from public.perspectives p join public.questions q on q.id = p.question_id
    where p.id = new.perspective_id and p.status = 'open' and q.status = 'open' for share;
  if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
  if replier = auth.uid() then raise exception 'FEEDBACK_FORBIDDEN'; end if;
  if asker <> auth.uid() and (new.rating is not null or cardinality(new.tags) > 0
                              or new.thank_you is not null) then
    raise exception 'FEEDBACK_FORBIDDEN';
  end if;
  return new;
end;
$$;
create trigger check_feedback before insert on public.feedback
for each row execute function private.check_feedback();

-- Feedback disappears only by cascade, from a deleted reply (whose row is
-- already gone) or from a rater deleting their account.
create function private.count_helpful() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.helpful then
    update public.perspectives set helpful_count = helpful_count + 1 where id = new.perspective_id;
  elsif tg_op = 'DELETE' and old.helpful then
    update public.perspectives set helpful_count = helpful_count - 1 where id = old.perspective_id;
  end if;
  return null;
end;
$$;
create trigger count_helpful after insert or delete on public.feedback
for each row execute function private.count_helpful();

create function private.check_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.question_id is not null then
    perform from public.questions where id = new.question_id and status = 'open'
      and author_id <> auth.uid() for update;
  else
    perform from public.perspectives p join public.questions q on q.id = p.question_id
      where p.id = new.perspective_id and p.status = 'open' and q.status = 'open'
        and p.replier_id <> auth.uid()
      for share of q for update of p;
  end if;
  if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
  return new;
end;
$$;
create trigger check_report before insert on public.reports
for each row execute function private.check_report();

-- Only count inserts that survived uniqueness checks. A reporter deleting
-- their account cancels outstanding reports but cannot undo a moderation hold.
create function private.count_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  delta integer := case when tg_op = 'DELETE' then -1 else 1 end;
  report public.reports := case when tg_op = 'DELETE' then old else new end;
begin
  if report.resolved_at is not null then return null; end if;
  if report.question_id is not null then
    update public.questions set report_count = report_count + delta,
      status = case when report_count + delta >= 3 then 'hidden' else status end
    where id = report.question_id;
  else
    update public.perspectives set report_count = report_count + delta,
      status = case when report_count + delta >= 3 then 'hidden' else status end
    where id = report.perspective_id;
  end if;
  return null;
end;
$$;
create trigger count_reports after insert or delete on public.reports
for each row execute function private.count_reports();

-- Replies and helpful marks honour the recipient's switches. Removal and
-- assessment-review notices are always delivered.
create function private.notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'feedback' then
    insert into public.notifications(user_id, kind, perspective_id)
      select u.id, 'feedback_received', p.id from public.perspectives p
      join public.profiles u on u.id = p.replier_id
      where p.id = new.perspective_id and u.notify_feedback;
  elsif tg_table_name = 'assessment_attempts' then
    insert into public.notifications(user_id, kind, attempt_id)
      values (new.user_id, 'assessment_reviewed', new.id);
  elsif tg_op = 'INSERT' then
    insert into public.notifications(user_id, kind, question_id, perspective_id)
      select u.id, 'new_perspective', q.id, new.id from public.questions q
      join public.profiles u on u.id = q.author_id
      where q.id = new.question_id and u.notify_perspectives;
  elsif tg_table_name = 'questions' then
    insert into public.notifications(user_id, kind, question_id)
      values (new.author_id, 'content_removed', new.id);
  else
    insert into public.notifications(user_id, kind, perspective_id)
      values (new.replier_id, 'content_removed', new.id);
  end if;
  return null;
end;
$$;
create trigger notify_feedback after insert on public.feedback
for each row when (new.helpful) execute function private.notify();
create trigger notify_reply after insert on public.perspectives
for each row execute function private.notify();
create trigger notify_review after update of status on public.assessment_attempts
for each row when (old.status <> new.status and new.status <> 'pending') execute function private.notify();
create trigger notify_question_removed after update of status on public.questions
for each row when (new.status = 'removed' and old.status <> new.status) execute function private.notify();
create trigger notify_reply_removed after update of status on public.perspectives
for each row when (new.status = 'removed' and old.status <> new.status) execute function private.notify();

revoke execute on all functions in schema private from public, anon, authenticated;

grant update (username, avatar_seed, bio, wants_to_ask, wants_to_help, onboarded, theme,
  notify_perspectives, notify_feedback) on public.profiles to authenticated;
grant insert (domain, body, hoped_for, preference, is_anonymous) on public.questions to authenticated;
grant insert (question_id, body, is_public), update (is_public) on public.perspectives to authenticated;
grant insert (perspective_id, helpful, rating, tags, thank_you) on public.feedback to authenticated;
grant insert (question_id, perspective_id, reason) on public.reports to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy edit_profile on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy ask on public.questions for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy reply on public.perspectives for insert to authenticated
  with check (replier_id = (select auth.uid()));
create policy share_reply on public.perspectives for update to authenticated
  using (replier_id = (select auth.uid())) with check (replier_id = (select auth.uid()));
create policy give_feedback on public.feedback for insert to authenticated
  with check (rater_id = (select auth.uid()));
create policy report on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
