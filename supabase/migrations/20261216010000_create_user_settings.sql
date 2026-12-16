-- Per-user dashboard settings, one row per user. For now this holds the
-- custom column layout (ids, names, order); the values themselves live in
-- applications.custom_fields, keyed by column id.

create table if not exists public.user_settings (
    user_id        uuid primary key default auth.uid()
                   references auth.users (id) on delete cascade,
    custom_columns jsonb not null default '[]'::jsonb
                   check (jsonb_typeof(custom_columns) = 'array'),
    updated_at     timestamptz not null default now()
);

alter table public.user_settings enable row level security;

-- Only signed-in users reach the table; anonymous requests get nothing.
-- No delete grant: the row goes away with the user (on delete cascade).
revoke all on public.user_settings from anon;
grant select, insert, update on public.user_settings to authenticated;

drop policy if exists "Users can read their own settings" on public.user_settings;
create policy "Users can read their own settings"
    on public.user_settings for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own settings" on public.user_settings;
create policy "Users can add their own settings"
    on public.user_settings for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own settings" on public.user_settings;
create policy "Users can update their own settings"
    on public.user_settings for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
