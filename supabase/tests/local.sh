#!/usr/bin/env bash
# Run against an isolated cluster, never a configured Supabase project.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/Applications/Postgres.app/Contents/Versions/latest/bin:$PATH"
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS
work=$(mktemp -d /tmp/unsaid-pg.XXXXXXXX)
PGPORT="$(node -e 'const s=require("net").createServer();s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
export PGHOST="$work" PGPORT PGUSER=postgres PGDATABASE=postgres
cleanup() {
  if test -f "$work/data/postmaster.pid"; then
    pg_ctl -D "$work/data" -m fast -w stop
  fi
  rm -rf "$work"
}
trap cleanup EXIT
initdb -D "$work/data" --username=postgres --auth=trust --encoding=UTF8 --locale=C >/dev/null
pg_ctl -D "$work/data" -o "-h '' -k $work -p $PGPORT" -l "$work/postgres.log" -w start
psql -Xq -v ON_ERROR_STOP=1 <<'SQL'
create role anon;
create role authenticated;
create role service_role bypassrls;
create role supabase_auth_admin;
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.jwt() returns jsonb language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb
$$;
create function auth.uid() returns uuid language sql stable as $$
  select (auth.jwt() ->> 'sub')::uuid
$$;
-- Exercise revokes even with broad Supabase-style defaults.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
SQL
for file in migrations/*.sql tests/*.sql; do
  echo "Running $file"
  psql -Xq -v ON_ERROR_STOP=1 -f "$file"
done

# Separate sessions hit the same account concurrently. The trigger must admit
# exactly five questions, with every other insert rejected by the limiter.
echo "Testing concurrent question inserts"
psql -Xq -v ON_ERROR_STOP=1 -c "insert into auth.users (id) values (md5('burst')::uuid)"
pids=()
for i in {1..10}; do
  psql -Xq -v ON_ERROR_STOP=1 >"$work/burst-$i" 2>&1 <<'SQL' &
set role authenticated;
select set_config('request.jwt.claims',jsonb_build_object('sub',md5('burst')::uuid)::text,false);
insert into public.questions(domain,body) values ('education','Is this a good plan for next year?');
SQL
  pids+=("$!")
done
accepted=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then
    accepted=$((accepted + 1))
  elif ! grep -q 'ERROR:  RATE_LIMITED' "$work/burst-$((i+1))"; then
    cat "$work/burst-$((i+1))" >&2
    exit 1
  fi
done
test "$accepted" = 5
test "$(psql -XAtq -v ON_ERROR_STOP=1 -c "select count(*) from public.questions where author_id = md5('burst')::uuid")" = 5

# Two signups race for one username: one wins, the other gets USERNAME_TAKEN.
echo "Testing concurrent signups with the same username"
pids=()
for i in 1 2; do
  psql -Xq -v ON_ERROR_STOP=1 >"$work/signup-$i" 2>&1 \
    -c "insert into auth.users (id, raw_user_meta_data) values (md5('race-$i')::uuid, '{\"username\":\"Race_Name\"}')" &
  pids+=("$!")
done
accepted=0
for i in 1 2; do
  if wait "${pids[$((i-1))]}"; then
    accepted=$((accepted + 1))
  elif ! grep -q 'ERROR:  USERNAME_TAKEN' "$work/signup-$i"; then
    cat "$work/signup-$i" >&2
    exit 1
  fi
done
test "$accepted" = 1
test "$(psql -XAtq -v ON_ERROR_STOP=1 -c "select count(*) from public.profiles where username = 'race_name'")" = 1
echo "All database checks passed"
