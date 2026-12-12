-- Use psql -v ON_ERROR_STOP=1 against a disposable database. Every fixture rolls back.
begin;
create function pg_temp.check_that(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
end;
$$;
create function pg_temp.reject(statement text, expected text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate = expected or (sqlstate = 'P0001' and sqlerrm = expected)
       or (sqlstate || ' ' || sqlerrm) = expected then return; end if;
    raise;
  end;
  raise exception 'Unexpectedly allowed %, expected %', statement, expected;
end;
$$;
create function pg_temp.login(alias text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', md5(alias)::uuid,
    'role', 'authenticated')::text, true);
end;
$$;
create function pg_temp.assess(d public.support_domain) returns uuid language sql as $$
  select public.submit_assessment(d, array_fill('I would ask about their priorities.'::text, array[5]));
$$;
create temporary table ids(name text primary key, id uuid);
grant select, insert on ids to authenticated;
create function pg_temp.ref(label text) returns uuid language sql as $$
  select id from pg_temp.ids where name = label
$$;
create function pg_temp.rep() returns public.my_reputation language sql as $$
  select r from public.my_reputation r
$$;

-- Signup: a supplied username is honoured exactly or rejected; only a
-- missing or blank one falls back to a quiet_ alias.
insert into auth.users(id, email, raw_user_meta_data)
select md5(n)::uuid, n || '@example.invalid', case n
  when 'missing' then null
  when 'blank' then '{"username":"  "}'::jsonb
  else jsonb_build_object('username', initcap(n)) end
from unnest(array['asker','helper','second','third','admin','viewer','missing','blank']) n;
update public.profiles set is_admin = true where username = 'admin';
do $$
begin
  perform pg_temp.reject($q$insert into auth.users(id, raw_user_meta_data)
    values (md5('taken')::uuid, '{"username":"ASKER"}')$q$, '23505 USERNAME_TAKEN');
  perform pg_temp.reject($q$insert into auth.users(id, raw_user_meta_data)
    values (md5('bad')::uuid, '{"username":"not valid!"}')$q$, '22023 USERNAME_INVALID');
  perform pg_temp.reject($q$insert into auth.users(id, raw_user_meta_data)
    values (md5('bad')::uuid, '{"username":42}')$q$, '22023 USERNAME_INVALID');
  perform pg_temp.check_that((select count(*) from public.profiles where username like 'quiet_%') = 2, 'fallback aliases');
  perform pg_temp.check_that((select username = 'asker' and avatar_seed = 'asker'
    from public.profiles where id = md5('asker')::uuid), 'lowercase username and avatar seed');
  perform pg_temp.check_that((select count(*) from public.assessment_questions) = 40, 'seed count');
  perform pg_temp.check_that(not exists (
    select from pg_class where relnamespace in ('public'::regnamespace, 'private'::regnamespace)
      and relkind = 'r' and not relrowsecurity), 'RLS');
  perform pg_temp.check_that(not exists (
    select from information_schema.columns where table_schema = 'public' and column_name = 'email'), 'no email');
  -- Before User Created hook, as Auth calls it.
  perform pg_temp.check_that(public.before_user_created('{"user":{"user_metadata":{"username":"Asker"}}}')
    = '{"error": {"http_code": 409, "message": "USERNAME_TAKEN"}}', 'hook taken');
  perform pg_temp.check_that(public.before_user_created('{"user":{"user_metadata":{"username":"a b"}}}')
    -> 'error' ->> 'message' = 'USERNAME_INVALID', 'hook invalid');
  perform pg_temp.check_that(public.before_user_created('{"user":{"user_metadata":{"username":"Fresh_1"}}}') = '{}', 'hook ok');
  perform pg_temp.check_that(public.before_user_created('{"user":{"user_metadata":{}}}') = '{}', 'hook none');
  perform pg_temp.check_that(has_function_privilege('supabase_auth_admin', 'public.before_user_created(jsonb)', 'execute'), 'hook grant');
end;
$$;

set local role anon;
do $$
begin
  perform pg_temp.check_that((select count(*) from public.public_profiles) = 8, 'public profiles');
  perform pg_temp.check_that(public.username_available('Fresh_Name'), 'available');
  perform pg_temp.check_that(not public.username_available('ASKER'), 'taken, case-insensitive');
  perform pg_temp.check_that(not public.username_available('ab'), 'too short');
  perform pg_temp.check_that(not public.username_available('dot.name'), 'invalid characters');
  perform pg_temp.check_that(not public.username_available(null), 'null');
  perform pg_temp.reject('select * from public.profiles', '42501');
  perform pg_temp.reject('select * from public.browse_questions', '42501');
  perform pg_temp.reject('select * from public.question_perspectives', '42501');
  perform pg_temp.reject('select * from public.received_feedback', '42501');
  perform pg_temp.reject('select public.help_feed()', '42501');
  perform pg_temp.reject('select public.admin_stats()', '42501');
  perform pg_temp.reject('select public.delete_question(gen_random_uuid())', '42501');
  perform pg_temp.reject($q$select public.before_user_created('{}')$q$, '42501');
end;
$$;
set local role authenticated;
do $$
declare
  reply uuid;
  item uuid;
  sample text;
  r record;
begin
  perform pg_temp.login('asker');
  perform pg_temp.check_that((select count(*) from public.profiles) = 1, 'only own profile');
  update public.profiles set username = 'AsKer', avatar_seed = 'Dusk', theme = 'tide', onboarded = true;
  perform pg_temp.check_that((select username = 'asker' and avatar_seed = 'dusk' from public.profiles), 'username normalization');
  perform pg_temp.reject($q$update public.profiles set avatar_seed = 'not ok'$q$, '23514');
  perform pg_temp.reject('update public.profiles set notify_moderation = false', '42703');
  perform pg_temp.reject('update public.profiles set notify_assessments = false', '42703');
  perform pg_temp.reject('update public.profiles set is_admin = true', '42501');
  perform pg_temp.check_that(public.username_available('fresh_name') and not public.username_available('asker'), 'authenticated availability');
  perform pg_temp.reject($q$select public.before_user_created('{}')$q$, '42501');
  perform pg_temp.reject('select public.admin_stats()', 'ADMIN_REQUIRED');
  perform pg_temp.reject('select public.admin_report_queue()', 'ADMIN_REQUIRED');
  perform pg_temp.reject('select public.admin_assessment_queue()', 'ADMIN_REQUIRED');
  perform pg_temp.reject($q$select public.admin_moderate('question', gen_random_uuid(), 'remove')$q$, 'ADMIN_REQUIRED');
  perform pg_temp.reject($q$select public.admin_review_assessment(gen_random_uuid(), 'qualified')$q$, 'ADMIN_REQUIRED');
  perform pg_temp.reject($q$update public.assessment_attempts set status = 'qualified'$q$, '42501');
  perform pg_temp.reject('delete from public.questions', '42501');
  perform pg_temp.reject($q$insert into public.questions(domain,body)
    values ('family',repeat(E'\n\t', 10))$q$, '23514');
  foreach sample in array array['say hi: alex.test+new@example.org', 'my phone +1 (234) 567-8901',
      'my handle is @Alex_42', 'find me at https://T.ME/test', 'instagram.com/test', 'x.com/name_here']
  loop
    perform pg_temp.reject(format('insert into public.questions(domain,body) values (''family'',%L)',sample), 'PII_DETECTED');
  end loop;
  perform pg_temp.reject($q$insert into public.questions(domain,body,hoped_for)
    values ('family','This is long enough','contact @someone')$q$, 'PII_DETECTED');

  with q as (insert into public.questions(domain, body, preference, is_anonymous) values
    ('family','Question one','any',true), ('family','Question two','lived',true),
    ('family','Question three','mixed',false), ('family','Trusted audience','trusted',true),
    ('money','Another domain','any',true) returning id, body)
  insert into pg_temp.ids select body, id from q;
  perform pg_temp.check_that((select count(*) from public.questions) = 5, 'own questions');
  perform pg_temp.check_that((select count(*) from public.browse_questions where is_mine) = 5, 'own in browse');
  perform pg_temp.reject($q$insert into public.questions(domain,body) values ('family','Sixth question')$q$, 'RATE_LIMITED');
  perform pg_temp.reject($q$insert into public.perspectives(question_id,body)
    values (pg_temp.ref('Question one'),'This is my answer')$q$, 'SELF_REPLY');

  -- 1. Browse feed for a signed-in user who has never been assessed.
  perform pg_temp.login('viewer');
  perform pg_temp.check_that((select count(*) from public.browse_questions) = 5, 'browse sees every open question');
  perform pg_temp.check_that((select count(*) from public.browse_questions where domain = 'family') = 4, 'domain filter');
  perform pg_temp.check_that((select array_agg(body) from (select body from public.browse_questions
    order by created_at desc, id desc limit 2 offset 1) page) = array['Trusted audience','Question three'], 'pagination');
  perform pg_temp.check_that((select author_username = 'asker' and not is_anonymous from public.browse_questions
    where body = 'Question three'), 'opted-out asker attributed');
  perform pg_temp.check_that((select count(*) from public.browse_questions where author_username is not null) = 1, 'askers anonymous by default');
  perform pg_temp.check_that(not exists (select from public.browse_questions where can_reply or is_mine or has_replied), 'viewer flags');
  perform pg_temp.reject('select author_id from public.browse_questions', '42703');
  perform pg_temp.check_that(not exists (select author_id from public.questions), 'no base-table leak');
  perform pg_temp.check_that(not exists (select from public.help_feed()), 'unassessed help feed empty');
  perform pg_temp.reject($q$insert into public.perspectives(question_id,body)
    values (pg_temp.ref('Question one'),'This is my answer')$q$, 'ASSESSMENT_REQUIRED');

  perform pg_temp.login('helper');
  perform pg_temp.reject($q$select public.submit_assessment('family',array['oops'])$q$, 'INVALID_ANSWERS');
  insert into pg_temp.ids values ('helper attempt', pg_temp.assess('family'));
  perform pg_temp.reject($q$select pg_temp.assess('family')$q$, 'ALREADY_ASSESSED');
  perform pg_temp.check_that((select count(*) from public.assessment_answers) = 5, 'all five answers saved');
  insert into public.questions(domain,body) values ('family','My own question');
  perform pg_temp.check_that((select count(*) from public.help_feed()) = 3, 'feed excludes own, trusted and other domains');
  perform pg_temp.check_that((select count(*) from public.browse_questions where can_reply) = 3, 'can_reply matches help feed');
  perform pg_temp.reject($q$insert into public.perspectives(question_id,body)
    values (pg_temp.ref('Trusted audience'),'This is my answer')$q$, 'TRUST_REQUIRED');
  perform pg_temp.reject($q$insert into public.perspectives(question_id,body)
    values (pg_temp.ref('Question one'),'Write me at @alex_22')$q$, 'PII_DETECTED');
  insert into public.perspectives(question_id,body)
    values (pg_temp.ref('Question one'),'That sounds very difficult.') returning id into reply;
  insert into pg_temp.ids values ('first reply', reply);
  perform pg_temp.reject($q$insert into public.perspectives(question_id,body)
    values (pg_temp.ref('Question one'),'Trying another reply')$q$, '23505');
  perform pg_temp.check_that((select count(*) from public.help_feed()) = 2, 'excludes answered');
  perform pg_temp.check_that((select has_replied and not can_reply from public.browse_questions
    where id = pg_temp.ref('Question one')), 'has_replied');
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful)
    values (pg_temp.ref('first reply'),true)$q$, 'FEEDBACK_FORBIDDEN');
  perform pg_temp.login('second');
  insert into pg_temp.ids values ('second attempt', pg_temp.assess('family'));
  perform pg_temp.check_that((select answer_count from public.help_feed() limit 1) = 0, 'least answered first');
  perform pg_temp.check_that((select answer_count from public.help_feed() offset 3 limit 1) = 1, 'most answered last');
  perform pg_temp.check_that(not exists (select from public.perspectives), 'only own replies');
  perform pg_temp.check_that(not exists (select from public.notifications), 'private notifications');
  update public.notifications set read_at = now();
  perform pg_temp.check_that(not found, 'no cross-user mark read');

  -- 3 and 7. Replies are attributed to everyone; anyone else may mark them helpful once.
  perform pg_temp.login('viewer');
  select * into strict r from public.question_perspectives where question_id = pg_temp.ref('Question one');
  perform pg_temp.check_that(r.username = 'helper' and r.avatar_seed = 'helper' and not r.is_qualified
    and r.qualified_domains = '{}' and r.replier_rating_count = 0 and r.replier_avg_rating is null
    and r.my_helpful is null and not r.is_mine and not r.on_my_question, 'attributed reply');
  perform pg_temp.reject('select replier_id from public.question_perspectives', '42703');
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful,rating)
    values (pg_temp.ref('first reply'),true,5)$q$, 'FEEDBACK_FORBIDDEN');
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful,thank_you)
    values (pg_temp.ref('first reply'),true,'Thanks')$q$, 'FEEDBACK_FORBIDDEN');
  insert into public.feedback(perspective_id,helpful) values (pg_temp.ref('first reply'),true);
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful)
    values (pg_temp.ref('first reply'),false)$q$, '23505');
  perform pg_temp.check_that((select my_helpful and helpful_count = 1 from public.question_perspectives
    where id = pg_temp.ref('first reply')), 'helpful mark counted');
  perform pg_temp.check_that((select count(*) from public.feedback) = 1, 'own marks readable');

  perform pg_temp.login('asker');
  perform pg_temp.check_that((select username = 'helper' and on_my_question from public.question_perspectives), 'asker sees replier');
  perform pg_temp.check_that((select kind = 'new_perspective' and read_at is null from public.notifications), 'reply notification');
  update public.notifications set read_at = now();
  update public.profiles set notify_perspectives = false;
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful,rating,tags)
    values (pg_temp.ref('first reply'),true,5,array['unrecognized'])$q$, '23514');
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful,rating,tags)
    values (pg_temp.ref('first reply'),true,5,array['Made me feel heard','Made me feel heard'])$q$, '23514');
  insert into public.feedback(perspective_id,helpful,rating,tags,thank_you)
    values (pg_temp.ref('first reply'),true,4,array['Made me feel heard'],'This helped me.');
  perform pg_temp.reject($q$insert into public.feedback(perspective_id,helpful,rating)
    values (pg_temp.ref('first reply'),true,5)$q$, '23505');

  perform pg_temp.login('helper');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'feedback_received') = 2, 'feedback notifications');
  r := pg_temp.rep();
  perform pg_temp.check_that(r.helpful_count = 2 and r.avg_rating = 4 and r.rating_count = 1
    and r.helpfulness_pct = 100 and r.kind_notes[1] = 'This helped me.', 'reputation');
  perform pg_temp.check_that((select helpful_count = 2 from public.perspectives), 'helpful counter');
  perform pg_temp.check_that((select count(*) = 2 and count(*) filter (where from_asker) = 1
    and max(rating) = 4 from public.received_feedback), 'received feedback');
  perform pg_temp.reject('select rater_id from public.received_feedback', '42703');
  perform pg_temp.check_that(not exists (select from public.feedback), 'feedback rows given only');
  perform pg_temp.check_that(not exists (select from public.public_perspectives), 'private by default');
  perform pg_temp.check_that(exists (select from public.question_perspectives), 'attributed while private');
  update public.perspectives set is_public = true;
  perform pg_temp.check_that((select count(*) from public.public_perspectives) = 1, 'opt-in public');
  foreach item in array array[pg_temp.ref('Question two'),pg_temp.ref('Question three')] loop
    perform pg_temp.login('helper');
    insert into public.perspectives(question_id,body,is_public) values (item,'A little support here.',true) returning id into reply;
    perform pg_temp.login('asker');
    insert into public.feedback(perspective_id,helpful,rating) values (reply,true,5);
  end loop;
  perform pg_temp.check_that((select count(*) from public.notifications) = 1, 'muted replies');
  perform pg_temp.login('third');
  insert into public.feedback(perspective_id,helpful) values (pg_temp.ref('first reply'),false);
  perform pg_temp.login('helper');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'feedback_received') = 4, 'unhelpful marks are silent');
  r := pg_temp.rep();
  perform pg_temp.check_that(r.helpful_count = 4 and r.rating_count = 3 and r.avg_rating = 4.67
    and r.helpfulness_pct = 80, 'mixed reputation');
  perform pg_temp.check_that((select preference = 'trusted' from public.help_feed()), 'three helpful unlock trusted');
  insert into public.perspectives(question_id,body) values (pg_temp.ref('Trusted audience'),'A trusted reply.') returning id into reply;
  insert into pg_temp.ids values ('trusted reply', reply);

  -- 2. Authors delete their own posts; everything hanging off them goes too.
  perform pg_temp.login('viewer');
  perform pg_temp.reject($q$select public.delete_question(pg_temp.ref('Question three'))$q$, 'ITEM_UNAVAILABLE');
  perform pg_temp.reject($q$select public.delete_perspective(pg_temp.ref('trusted reply'))$q$, 'ITEM_UNAVAILABLE');
  perform pg_temp.login('asker');
  perform public.delete_question(pg_temp.ref('Question three'));
  perform pg_temp.reject($q$select public.delete_question(pg_temp.ref('Question three'))$q$, 'ITEM_UNAVAILABLE');
  perform pg_temp.check_that(not exists (select from public.browse_questions where body = 'Question three'), 'deleted question gone');
  perform pg_temp.login('helper');
  r := pg_temp.rep();
  perform pg_temp.check_that(r.helpful_count = 3 and r.rating_count = 2 and r.avg_rating = 4.5
    and r.helpfulness_pct = 75, 'reputation recomputed');
  perform pg_temp.check_that((select count(*) from public.perspectives) = 3, 'cascaded reply');
  perform pg_temp.check_that((select count(*) from public.public_perspectives) = 2, 'gone from profile');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'feedback_received') = 3, 'cascaded notification');
  perform public.delete_perspective(pg_temp.ref('trusted reply'));
  perform pg_temp.check_that((select count(*) from public.perspectives) = 2, 'deleted reply');
  perform pg_temp.check_that((select answer_count = 0 from public.browse_questions
    where id = pg_temp.ref('Trusted audience')), 'answer count after delete');

  -- 4. Admin review with usernames, notes and re-review.
  perform pg_temp.login('admin');
  perform pg_temp.check_that((select pending_assessments = 2 and qualified_repliers = 0 from public.admin_stats()), 'stats');
  perform pg_temp.check_that((select array_agg(username order by username) from public.admin_assessment_queue()
    where cardinality(prompts) = 5 and cardinality(answers) = 5) = array['helper','second'], 'review queue');
  perform pg_temp.reject($q$select public.admin_review_assessment(gen_random_uuid(),'qualified')$q$, 'INVALID_REVIEW');
  perform pg_temp.reject($q$select public.admin_review_assessment(pg_temp.ref('second attempt'),'qualified',repeat('x',501))$q$, '23514');
  perform public.admin_review_assessment(pg_temp.ref('second attempt'),'qualified','Lovely answers.');
  perform public.admin_review_assessment(pg_temp.ref('helper attempt'),'not_qualified','Needs more care.');
  perform pg_temp.check_that(not exists (select from public.admin_assessment_queue()), 'pending queue empty');
  perform pg_temp.check_that((select username = 'second' and reviewer_note = 'Lovely answers.' and reviewed_at is not null
    from public.admin_assessment_queue('qualified')), 'reviewed queue');
  perform pg_temp.check_that((select qualified_repliers = 1 and pending_assessments = 0 from public.admin_stats()), 'qualified stat');
  perform pg_temp.login('second');
  perform pg_temp.check_that(exists(select from public.help_feed() where preference = 'trusted'), 'qualified access');
  perform pg_temp.check_that((select reviewer_note = 'Lovely answers.' from public.assessment_attempts), 'applicant sees note');
  perform pg_temp.check_that(not exists(select from public.feedback), 'feedback private');

  -- 5 and 6. Not qualified blocks the domain; retaking reopens it. Review notices always arrive.
  perform pg_temp.login('viewer');
  insert into public.questions(domain,body) values ('family','Viewer family question') returning id into item;
  insert into pg_temp.ids values ('viewer question', item);
  perform pg_temp.login('helper');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'assessment_reviewed') = 1, 'review notice');
  perform pg_temp.check_that(not exists(select from public.help_feed()), 'not qualified feed');
  perform pg_temp.check_that(not exists(select from public.browse_questions where can_reply), 'not qualified can_reply');
  perform pg_temp.check_that((select array_length(domains, 1) is null from public.public_profiles where username = 'helper'), 'not qualified profile domains');
  perform pg_temp.reject($q$insert into public.perspectives(question_id,body)
    values (pg_temp.ref('viewer question'),'Here is a thought.')$q$, 'NOT_QUALIFIED');
  perform pg_temp.check_that(pg_temp.assess('family') = pg_temp.ref('helper attempt'), 'retake keeps attempt');
  perform pg_temp.check_that((select status = 'pending' and reviewer_note is null and reviewed_at is null
    from public.assessment_attempts), 'retake reopens');
  perform pg_temp.check_that((select count(*) from public.assessment_answers) = 5, 'retake replaces answers');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'assessment_reviewed') = 1, 'retake is silent');
  perform pg_temp.reject($q$select pg_temp.assess('family')$q$, 'ALREADY_ASSESSED');
  insert into public.perspectives(question_id,body) values (pg_temp.ref('viewer question'),'Here is a thought.') returning id into reply;
  insert into pg_temp.ids values ('viewer reply', reply);
  perform pg_temp.login('viewer');
  insert into public.feedback(perspective_id,helpful,thank_you) values (reply,true,'Thanks for this.');
  perform pg_temp.login('admin');
  perform public.admin_review_assessment(pg_temp.ref('helper attempt'),'qualified');
  perform public.admin_review_assessment(pg_temp.ref('second attempt'),'not_qualified','On reflection, not yet.');
  perform pg_temp.check_that((select qualified_repliers = 1 from public.admin_stats()), 're-review stat');
  perform pg_temp.login('second');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'assessment_reviewed') = 2, 're-review notice');
  perform pg_temp.check_that(not exists(select from public.help_feed()), 're-review blocks');
  perform pg_temp.login('viewer');
  perform pg_temp.check_that((select is_qualified and qualified_domains = '{family}' and replier_avg_rating = 4.5
    from public.question_perspectives where id = pg_temp.ref('viewer reply')), 'qualified badge');
  perform pg_temp.login('helper');
  perform pg_temp.check_that((select kind_notes[1] = 'Thanks for this.' from public.my_reputation), 'asker note without rating');
  perform pg_temp.login('viewer');
  perform public.delete_question(pg_temp.ref('viewer question'));

  -- Reports and moderation.
  perform pg_temp.login('third');
  perform pg_temp.assess('family');
  foreach sample in array array['second','third','helper'] loop
    perform pg_temp.login(sample);
    insert into public.reports(question_id,reason) values (pg_temp.ref('Question two'),'Spam');
    if sample = 'second' then
      perform pg_temp.reject($q$insert into public.reports(question_id,reason)
        values (pg_temp.ref('Question two'),'Other')$q$, '23505');
    end if;
    if sample <> 'helper' then
      perform pg_temp.check_that(exists(select from public.browse_questions where body = 'Question two'), 'still visible');
    end if;
  end loop;
  perform pg_temp.login('third');
  perform pg_temp.check_that(not exists(select from public.browse_questions where body = 'Question two'), 'third report hides');
  perform pg_temp.reject($q$insert into public.reports(question_id,reason)
    values (pg_temp.ref('Question two'),'Spam')$q$, 'ITEM_UNAVAILABLE');
  perform pg_temp.login('asker');
  perform pg_temp.check_that((select status = 'hidden' from public.questions where body = 'Question two'), 'author sees hold');
  perform pg_temp.reject($q$insert into public.reports(question_id,reason)
    values (pg_temp.ref('Question one'),'Spam')$q$, 'ITEM_UNAVAILABLE');
  perform pg_temp.login('admin');
  perform pg_temp.check_that((select status = 'hidden' and report_count = 3 and cardinality(reasons) = 3
    from public.admin_report_queue()), 'report queue');
  perform public.admin_moderate('question',pg_temp.ref('Question two'),'restore');
  perform pg_temp.check_that(not exists(select from public.admin_report_queue()), 'restore clears queue');
  perform pg_temp.login('third');
  perform pg_temp.check_that(exists(select from public.browse_questions where body = 'Question two'), 'restored feed');
  foreach sample in array array['second','third','viewer'] loop
    perform pg_temp.login(sample);
    insert into public.reports(perspective_id,reason) values (pg_temp.ref('first reply'),'Other');
  end loop;
  perform pg_temp.check_that(not exists(select from public.question_perspectives
    where id = pg_temp.ref('first reply')), 'hidden reply');
  perform pg_temp.check_that((select count(*) from public.public_perspectives) = 1, 'hidden public reply');
  perform pg_temp.login('admin');
  perform public.admin_moderate('perspective',pg_temp.ref('first reply'),'remove');
  perform public.admin_moderate('question',pg_temp.ref('Question two'),'remove');
  perform pg_temp.login('asker');
  perform pg_temp.check_that(exists(select from public.notifications where kind = 'content_removed'), 'question removed');
  perform pg_temp.login('helper');
  perform pg_temp.check_that((select count(*) from public.notifications where kind = 'content_removed') = 1, 'reply removed');
  perform public.delete_account();
end;
$$;
reset role;
do $$
begin
  perform pg_temp.check_that(not exists(select from auth.users where id = md5('helper')::uuid), 'auth deleted');
  perform pg_temp.check_that(not exists(select from public.perspectives), 'replies deleted');
  perform pg_temp.check_that(not exists(select from public.feedback), 'feedback deleted');
  perform pg_temp.check_that(not exists(select from public.assessment_answers
    where attempt_id = pg_temp.ref('helper attempt')), 'assessment answers deleted');
end;
$$;
rollback;
