-- Run once in the Supabase SQL Editor on a new Boplox project.
create table public.boplox_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_А-Яа-яІіЇїЄєҐґ]{3,20}$'),
  colors jsonb not null default '{}'::jsonb check (jsonb_typeof(colors) = 'object' and pg_column_size(colors) < 2048),
  accessories jsonb not null default '{}'::jsonb check (jsonb_typeof(accessories) = 'object' and pg_column_size(accessories) < 2048),
  created_at timestamptz not null default now()
);
create unique index boplox_username_unique on public.boplox_profiles (lower(username));
alter table public.boplox_profiles enable row level security;
revoke all on public.boplox_profiles from anon, authenticated;
grant select on public.boplox_profiles to authenticated;
grant update (colors, accessories) on public.boplox_profiles to authenticated;
create policy boplox_read_own on public.boplox_profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy boplox_update_own on public.boplox_profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create schema if not exists boplox_private;
revoke all on schema boplox_private from public, anon, authenticated;
create function boplox_private.boplox_create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.boplox_profiles (id, username)
  values (new.id, new.raw_user_meta_data->>'username');
  return new;
end;
$$;
revoke all on function boplox_private.boplox_create_profile() from public;
create trigger boplox_auth_profile after insert on auth.users
  for each row execute function boplox_private.boplox_create_profile();

-- Private Realtime channels for signed-in players.
create policy boplox_realtime_read on realtime.messages for select to authenticated
  using (
    ((select realtime.topic()) = 'boplox:lobby' or (select realtime.topic()) like 'boplox:room:%')
    and extension in ('broadcast', 'presence')
  );
create policy boplox_realtime_write on realtime.messages for insert to authenticated
  with check (
    ((select realtime.topic()) = 'boplox:lobby' or (select realtime.topic()) like 'boplox:room:%')
    and extension in ('broadcast', 'presence')
  );
