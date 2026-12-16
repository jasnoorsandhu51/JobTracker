-- A free-tier Supabase project is paused after a week without activity.
-- .github/workflows/keep-alive.yml calls this function on a schedule so the
-- live demo stays up. It runs a real query against Postgres but reads no
-- table and returns nothing but the server time, so it is safe to expose to
-- anonymous callers.

create or replace function public.keep_alive()
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$
    select now();
$$;

revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;
