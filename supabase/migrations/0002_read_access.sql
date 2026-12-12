-- These security-barrier views deliberately run with owner privileges. Apply
-- visibility tests here, before exposing any columns to the caller's filters.
-- Views must not call private functions: function privileges are checked
-- against the caller, so gate logic is written inline.

-- Feedback on active replies to open questions. Ratings and notes come only
-- from askers; helpful marks come from anyone who isn't the replier.
create view private.reputation as
select p.replier_id,
       round(avg(f.rating), 2) as avg_rating,
       round(100 * avg(f.helpful::int), 1) as helpfulness_pct,
       count(f.rating)::int as rating_count,
       count(*) filter (where f.helpful)::int as helpful_count,
       array_agg(f.thank_you order by f.created_at desc)
         filter (where nullif(btrim(f.thank_you), '') is not null) as kind_notes
from public.feedback f
join public.perspectives p on p.id = f.perspective_id
join public.questions q on q.id = p.question_id
where p.status = 'open' and q.status = 'open'
group by p.replier_id;

create view public.public_profiles with (security_barrier = true) as
select u.username, u.avatar_seed, u.bio,
       array(select a.domain from public.assessment_attempts a
             where a.user_id = u.id and a.status <> 'not_qualified' order by a.domain) as domains,
       array(select a.domain from public.assessment_attempts a
             where a.user_id = u.id and a.status = 'qualified' order by a.domain) as qualified_domains,
       (select count(*)::int from public.perspectives p
        join public.questions q on q.id = p.question_id
        where p.replier_id = u.id and p.status = 'open' and q.status = 'open') as perspective_count,
       r.avg_rating, r.helpfulness_pct, coalesce(r.rating_count, 0) as rating_count,
       coalesce(r.helpful_count, 0) as helpful_count
from public.profiles u left join private.reputation r on r.replier_id = u.id;

create view public.public_perspectives with (security_barrier = true) as
select p.id, u.username, q.domain, p.body, p.created_at, p.helpful_count
from public.perspectives p
join public.profiles u on u.id = p.replier_id
join public.questions q on q.id = p.question_id
where p.is_public and p.status = 'open' and q.status = 'open';

create view public.my_reputation with (security_barrier = true) as
select r.avg_rating, r.helpfulness_pct, coalesce(r.rating_count, 0) as rating_count,
       coalesce(r.helpful_count, 0) as helpful_count, coalesce(r.kind_notes, '{}') as kind_notes
from public.profiles u left join private.reputation r on r.replier_id = u.id
where u.id = (select auth.uid());

-- Every open question, for any signed-in user. The asker's username appears
-- only on questions they chose to post without anonymity. can_reply mirrors
-- the reply checks in private.check_post().
create view public.browse_questions with (security_barrier = true) as
select q.id, q.domain, q.body, q.hoped_for, q.preference, q.is_anonymous,
       case when not q.is_anonymous then u.username end as author_username,
       q.created_at,
       (select count(*)::int from public.perspectives p
        where p.question_id = q.id and p.status = 'open') as answer_count,
       q.author_id = (select auth.uid()) as is_mine,
       exists (select from public.perspectives p
               where p.question_id = q.id and p.replier_id = (select auth.uid())) as has_replied,
       q.author_id <> (select auth.uid())
         and not exists (select from public.perspectives p
                         where p.question_id = q.id and p.replier_id = (select auth.uid()))
         and exists (
           select from public.assessment_attempts a
           where a.user_id = (select auth.uid()) and a.domain = q.domain and a.status <> 'not_qualified'
             and (q.preference <> 'trusted' or a.status = 'qualified' or
                  (select r.helpful_count from private.reputation r
                   where r.replier_id = (select auth.uid())) >= 3)
         ) as can_reply
from public.questions q
join public.profiles u on u.id = q.author_id
where q.status = 'open' and (select auth.uid()) is not null;

-- Active replies to open questions, attributed to their replier. The flag
-- is_public only controls listing on the replier's public profile.
create view public.question_perspectives with (security_barrier = true) as
select p.id, p.question_id, q.domain, p.body, p.created_at, p.helpful_count,
       u.username, u.avatar_seed,
       exists (select from public.assessment_attempts a
               where a.user_id = p.replier_id and a.domain = q.domain and a.status = 'qualified') as is_qualified,
       array(select a.domain from public.assessment_attempts a
             where a.user_id = p.replier_id and a.status = 'qualified' order by a.domain) as qualified_domains,
       r.avg_rating as replier_avg_rating, r.helpfulness_pct as replier_helpfulness_pct,
       coalesce(r.rating_count, 0) as replier_rating_count,
       coalesce(r.helpful_count, 0) as replier_helpful_count,
       p.replier_id = (select auth.uid()) as is_mine,
       q.author_id = (select auth.uid()) as on_my_question,
       (select f.helpful from public.feedback f
        where f.perspective_id = p.id and f.rater_id = (select auth.uid())) as my_helpful
from public.perspectives p
join public.questions q on q.id = p.question_id
join public.profiles u on u.id = p.replier_id
left join private.reputation r on r.replier_id = p.replier_id
where p.status = 'open' and q.status = 'open' and (select auth.uid()) is not null;

-- Feedback on the caller's own replies, without the rater's identity.
create view public.received_feedback with (security_barrier = true) as
select f.id, f.perspective_id, f.helpful, f.rating, f.tags, f.thank_you, f.created_at,
       f.rater_id = q.author_id as from_asker
from public.feedback f
join public.perspectives p on p.id = f.perspective_id
join public.questions q on q.id = p.question_id
where p.replier_id = (select auth.uid());

revoke all on public.public_profiles, public.public_perspectives, public.my_reputation,
  public.browse_questions, public.question_perspectives, public.received_feedback
  from public, anon, authenticated;
grant select on public.public_profiles, public.public_perspectives to anon, authenticated;
grant select on public.my_reputation, public.browse_questions, public.question_perspectives,
  public.received_feedback to authenticated;

grant select on public.profiles, public.questions, public.perspectives, public.feedback,
  public.reports, public.notifications, public.assessment_questions,
  public.assessment_attempts, public.assessment_answers to authenticated;

create policy profile_owner on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy question_author on public.questions for select to authenticated
  using (author_id = (select auth.uid()));
create policy perspective_author on public.perspectives for select to authenticated
  using (replier_id = (select auth.uid()));
create policy report_owner on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));
create policy notification_owner on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy read_prompts on public.assessment_questions for select to authenticated using (true);
create policy attempt_owner on public.assessment_attempts for select to authenticated
  using (user_id = (select auth.uid()));
create policy answer_owner on public.assessment_answers for select to authenticated
  using (attempt_id in (select id from public.assessment_attempts));
create policy feedback_rater on public.feedback for select to authenticated
  using (rater_id = (select auth.uid()));

create function public.help_feed() returns setof public.browse_questions
language sql stable security invoker set search_path = '' as $$
  select q.* from public.browse_questions q
  where q.can_reply
  order by q.answer_count, q.created_at, q.id;
$$;
revoke all on function public.help_feed() from public, anon, authenticated;
grant execute on function public.help_feed() to authenticated;
