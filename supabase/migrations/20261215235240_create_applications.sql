-- Job applications, one row per application, owned by a Supabase Auth user.
-- Row Level Security limits every read and write to the row's owner, so
-- users are isolated by the database itself, not only by app code.

create table if not exists public.applications (
    id            uuid primary key default gen_random_uuid(),
    user_id       uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
    company       text not null,
    role          text not null,
    status        text not null default 'Applied'
                  check (status in ('Applied', 'Interview', 'Offer', 'Rejected')),
    applied_at    date not null default current_date,
    notes         text not null default '',
    location      text,
    link          text,
    tags          text[],
    custom_fields jsonb not null default '{}'::jsonb,
    created_at    timestamptz not null default now()
);

-- The dashboard lists a user's rows newest first.
create index if not exists applications_user_id_applied_at_idx
    on public.applications (user_id, applied_at desc);

alter table public.applications enable row level security;

-- Only signed-in users reach the table; anonymous requests get nothing.
revoke all on public.applications from anon;
grant select, insert, update, delete on public.applications to authenticated;

-- (select auth.uid()) is evaluated once per query instead of once per row.
drop policy if exists "Users can read their own applications" on public.applications;
create policy "Users can read their own applications"
    on public.applications for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own applications" on public.applications;
create policy "Users can add their own applications"
    on public.applications for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own applications" on public.applications;
create policy "Users can update their own applications"
    on public.applications for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own applications" on public.applications;
create policy "Users can delete their own applications"
    on public.applications for delete to authenticated
    using ((select auth.uid()) = user_id);
