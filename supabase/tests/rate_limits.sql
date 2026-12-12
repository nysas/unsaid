begin;
insert into auth.users(id) select md5('rate-' || n)::uuid from generate_series(1,6) n;
set local role authenticated;
do $$
declare
  remaining uuid;
  n integer;
begin
  -- Five independent askers create test questions without bypassing triggers.
  for n in 1..5 loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub', md5('rate-' || n)::uuid)::text, true);
    insert into public.questions(domain,body)
    select 'career', format('A work question %s / %s', n, i) from generate_series(1,5) i;
  end loop;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', md5('rate-6')::uuid)::text, true);
  perform public.submit_assessment('career',array_fill('I would listen carefully.'::text,array[5]));

  insert into public.reports(question_id,reason) select id,'Spam' from public.help_feed() limit 20;
  insert into public.perspectives(question_id,body) select id,'I would start here.' from public.help_feed() limit 20;
  select id into strict remaining from public.help_feed() limit 1;
  begin
    insert into public.reports(question_id,reason) values (remaining,'Spam');
    raise exception 'Unexpectedly allowed report 21';
  exception when raise_exception then
    if sqlerrm <> 'RATE_LIMITED' then raise; end if;
  end;
  begin
    insert into public.perspectives(question_id,body) values (remaining,'Another perspective.');
    raise exception 'Unexpectedly allowed reply 21';
  exception when raise_exception then
    if sqlerrm <> 'RATE_LIMITED' then raise; end if;
  end;
end;
$$;
reset role;
-- Advance just one event in each window beyond an hour ago.
update private.activity set happened_at = clock_timestamp() - interval '61 minutes'
where ctid in (select distinct on (kind, user_id) ctid from private.activity order by kind, user_id, happened_at);
set local role authenticated;
do $$
declare
  remaining uuid;
begin
  select id into strict remaining from public.help_feed() limit 1;
  insert into public.reports(question_id,reason) values (remaining,'Spam');
  insert into public.perspectives(question_id,body) values (remaining,'One hour later.');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', md5('rate-1')::uuid)::text, true);
  insert into public.questions(domain,body) values ('career','Another question.');
  begin
    insert into public.questions(domain,body) values ('career','One too many questions.');
    raise exception 'Unexpectedly allowed another question';
  exception when raise_exception then
    if sqlerrm <> 'RATE_LIMITED' then raise; end if;
  end;
  perform public.delete_account();
end;
$$;
reset role;
do $$
begin
  if exists (select from public.questions where author_id = md5('rate-1')::uuid)
    or exists (select from public.reports r where not exists (select from public.questions q where q.id = r.question_id))
    or exists (select from public.perspectives p where not exists (select from public.questions q where q.id = p.question_id))
    then raise exception 'Account deletion did not cascade'; end if;
end;
$$;
rollback;
