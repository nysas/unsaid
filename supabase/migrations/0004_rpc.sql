-- One attempt per domain. After a "not qualified" review the same attempt
-- can be retaken: its answers are replaced and it returns to pending.
create function public.submit_assessment(p_domain public.support_domain, p_answers text[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  attempt uuid;
  previous public.assessment_status;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if array_dims(p_answers) is distinct from '[1:5]' or p_domain is null or
     exists (select from unnest(p_answers) a where a is null or length(btrim(a, E' \t\n\r\f\013')) < 10 or length(a) > 2000)
  then raise exception 'INVALID_ANSWERS'; end if;
  select id, status into attempt, previous from public.assessment_attempts
    where user_id = auth.uid() and domain = p_domain for update;
  if found then
    if previous <> 'not_qualified' then raise exception 'ALREADY_ASSESSED'; end if;
    delete from public.assessment_answers where attempt_id = attempt;
    update public.assessment_attempts
      set status = 'pending', reviewer_note = null, reviewed_at = null, created_at = now()
      where id = attempt;
  else
    insert into public.assessment_attempts(domain) values (p_domain)
      on conflict (user_id, domain) do nothing returning id into attempt;
    if attempt is null then raise exception 'ALREADY_ASSESSED'; end if;
  end if;
  insert into public.assessment_answers(attempt_id, question_id, answer)
    select attempt, id, btrim(p_answers[position]) from public.assessment_questions
    where domain = p_domain;
  if (select count(*) from public.assessment_answers where attempt_id = attempt) <> 5 then
    raise exception 'INVALID_ANSWERS';
  end if;
  return attempt;
end;
$$;

create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = auth.uid();
  if not found then raise exception 'AUTH_REQUIRED'; end if;
end;
$$;

-- Public, so the signup form can check before calling Auth. Usernames are
-- already public through public_profiles, so this reveals nothing new.
create function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select n.v is not null and not exists (select from public.profiles where username = n.v)
  from (select private.normalize_username(p_username) as v) n;
$$;

-- Deleting a question also deletes its replies, their feedback, reports and
-- notifications. Reputation views recompute from what remains.
create function public.delete_question(p_question_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  delete from public.questions where id = p_question_id and author_id = auth.uid();
  if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
end;
$$;

create function public.delete_perspective(p_perspective_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  delete from public.perspectives where id = p_perspective_id and replier_id = auth.uid();
  if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
end;
$$;

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select from public.profiles where id = auth.uid() and is_admin) then
    raise exception 'ADMIN_REQUIRED';
  end if;
end;
$$;
revoke all on function private.require_admin() from public, anon, authenticated;

create function public.admin_stats() returns table (
  user_count bigint, question_count bigint, perspective_count bigint, qualified_repliers bigint,
  pending_assessments bigint, unresolved_reports bigint, hidden_items bigint
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query select
    (select count(*) from public.profiles),
    (select count(*) from public.questions),
    (select count(*) from public.perspectives),
    (select count(distinct user_id) from public.assessment_attempts where status = 'qualified'),
    (select count(*) from public.assessment_attempts where status = 'pending'),
    (select count(*) from public.reports where resolved_at is null),
    (select count(*) from public.questions where status = 'hidden') +
    (select count(*) from public.perspectives where status = 'hidden');
end;
$$;

create function public.admin_assessment_queue(p_status public.assessment_status default 'pending')
returns table (
  attempt_id uuid, username text, domain public.support_domain, status public.assessment_status,
  reviewer_note text, created_at timestamptz, reviewed_at timestamptz, prompts text[], answers text[]
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query
    select a.id, u.username::text, a.domain, a.status, a.reviewer_note, a.created_at, a.reviewed_at,
           array_agg(q.prompt order by q.position), array_agg(r.answer order by q.position)
    from public.assessment_attempts a
    join public.profiles u on u.id = a.user_id
    join public.assessment_answers r on r.attempt_id = a.id
    join public.assessment_questions q on q.id = r.question_id
    where a.status = coalesce(p_status, 'pending')
    group by a.id, u.username order by a.created_at, a.id;
end;
$$;

-- Any attempt can be (re-)reviewed. Setting pending undoes a review. The
-- note is shown to the applicant; null or blank clears it.
create function public.admin_review_assessment(
  p_attempt_id uuid, p_status public.assessment_status, p_note text default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_status is null then raise exception 'INVALID_REVIEW'; end if;
  update public.assessment_attempts
    set status = p_status, reviewer_note = nullif(btrim(p_note), ''),
        reviewed_at = case when p_status = 'pending' then null else clock_timestamp() end
  where id = p_attempt_id;
  if not found then raise exception 'INVALID_REVIEW'; end if;
end;
$$;

create function public.admin_report_queue() returns table (
  item_type text, item_id uuid, body text, status public.item_status,
  report_count integer, reasons text[], last_report_at timestamptz
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query
    with items as (
      select 'question' as kind, q.id, q.body, q.status, q.report_count
        from public.questions q where q.report_count > 0 or q.status = 'hidden'
      union all
      select 'perspective', p.id, p.body, p.status, p.report_count
        from public.perspectives p where p.report_count > 0 or p.status = 'hidden'
    )
    select i.kind, i.id, i.body, i.status, i.report_count,
      coalesce(array_agg(r.reason order by r.created_at) filter (where r.id is not null), '{}'),
      max(r.created_at)
    from items i left join public.reports r on r.resolved_at is null and
      ((i.kind = 'question' and i.id = r.question_id) or
       (i.kind = 'perspective' and i.id = r.perspective_id))
    group by i.kind, i.id, i.body, i.status, i.report_count
    order by i.report_count desc, max(r.created_at), i.id;
end;
$$;

create function public.admin_moderate(p_item_type text, p_item_id uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  next_status public.item_status;
begin
  perform private.require_admin();
  if p_action is null or p_action not in ('restore', 'remove') then
    raise exception 'INVALID_MODERATION';
  end if;
  next_status := case p_action when 'restore' then 'open' else 'removed' end;
  if p_item_type = 'question' then
    update public.questions set status = next_status, report_count = 0 where id = p_item_id;
    if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
    update public.reports set resolved_at = clock_timestamp()
      where question_id = p_item_id and resolved_at is null;
  elsif p_item_type = 'perspective' then
    update public.perspectives set status = next_status, report_count = 0 where id = p_item_id;
    if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
    update public.reports set resolved_at = clock_timestamp()
      where perspective_id = p_item_id and resolved_at is null;
  else
    raise exception 'INVALID_MODERATION';
  end if;
end;
$$;

revoke all on function public.submit_assessment(public.support_domain, text[]), public.delete_account(),
  public.username_available(text), public.delete_question(uuid), public.delete_perspective(uuid),
  public.admin_stats(), public.admin_assessment_queue(public.assessment_status),
  public.admin_review_assessment(uuid, public.assessment_status, text), public.admin_report_queue(),
  public.admin_moderate(text, uuid, text) from public, anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.submit_assessment(public.support_domain, text[]), public.delete_account(),
  public.delete_question(uuid), public.delete_perspective(uuid),
  public.admin_stats(), public.admin_assessment_queue(public.assessment_status),
  public.admin_review_assessment(uuid, public.assessment_status, text), public.admin_report_queue(),
  public.admin_moderate(text, uuid, text) to authenticated;
