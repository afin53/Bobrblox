create table public.boplox_public_places (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 data jsonb not null,
 created_at timestamptz not null default now(),
 check (data ?& array['name','parts','spawn','ground']),
 check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 300000),
 check (jsonb_typeof(data->'name') = 'string' and char_length(data->>'name') between 1 and 40),
 check (jsonb_typeof(data->'parts') = 'array' and jsonb_array_length(data->'parts') <= 250),
 check (coalesce(jsonb_typeof(data->'rules'),'array') = 'array' and coalesce(jsonb_array_length(data->'rules'),0) <= 50)
);
alter table public.boplox_public_places enable row level security;
revoke all on public.boplox_public_places from anon, authenticated;
grant select on public.boplox_public_places to anon, authenticated;
grant insert(data) on public.boplox_public_places to authenticated;
grant delete on public.boplox_public_places to authenticated;
create policy boplox_places_read on public.boplox_public_places for select using (true);
create policy boplox_places_insert on public.boplox_public_places for insert to authenticated with check (user_id = (select auth.uid()));
create policy boplox_places_delete_own on public.boplox_public_places
 for delete to authenticated using (user_id = (select auth.uid()));
create index on public.boplox_public_places(user_id,created_at);
create function boplox_private.limit_public_places() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,0));
 if (select count(*) from public.boplox_public_places where user_id=new.user_id and created_at > now()-interval '1 hour') >= 5 then
  raise exception 'Maximum 5 places per hour';
 end if;
 if lower(new.data->>'name') ~ '(хуй|пизд|пізд|бляд|fuck|shit|bitch)' then raise exception 'Invalid place name'; end if;
 return new;
end; $$;
revoke all on function boplox_private.limit_public_places() from public;
create trigger boplox_limit_places before insert on public.boplox_public_places for each row execute function boplox_private.limit_public_places();
create table public.boplox_votes (
 user_id uuid not null references auth.users(id) on delete cascade,
 game_id text not null check (char_length(game_id) between 1 and 80),
 value smallint not null check (value in (-1,1)),
 primary key(user_id,game_id)
);
alter table public.boplox_votes enable row level security;
revoke all on public.boplox_votes from anon, authenticated;
grant select on public.boplox_votes to authenticated;
create policy boplox_votes_own on public.boplox_votes for select to authenticated using (user_id=(select auth.uid()));
create function public.boplox_vote(p_game_id text,p_value integer) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
 if u is null or p_value not in (-1,0,1) or p_game_id is null or char_length(p_game_id)>80 then raise exception 'Invalid vote'; end if;
 if p_game_id not in ('baseplate','garden','network','obby','drive','football','skyline','crystals','pulse','cozy')
    and not exists(select 1 from public.boplox_public_places where 'community-'||id::text=p_game_id) then raise exception 'Unknown place'; end if;
 if p_value=0 then delete from public.boplox_votes where user_id=u and game_id=p_game_id;
 else insert into public.boplox_votes(user_id,game_id,value) values(u,p_game_id,p_value)
 on conflict(user_id,game_id) do update set value=excluded.value; end if;
end; $$;
revoke all on function public.boplox_vote(text,integer) from public,anon;
grant execute on function public.boplox_vote(text,integer) to authenticated;
create table public.boplox_plays (
 user_id uuid not null references auth.users(id) on delete cascade,
 game_id text not null, day date not null default current_date,
 primary key(user_id,game_id,day)
);
alter table public.boplox_plays enable row level security;
revoke all on public.boplox_plays from anon,authenticated;
create function public.boplox_play(p_game_id text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
 if u is null or p_game_id is null or (p_game_id not in ('baseplate','garden','network','obby','drive','football','skyline','crystals','pulse','cozy')
 and not exists(select 1 from public.boplox_public_places where 'community-'||id::text=p_game_id)) then return; end if;
 insert into public.boplox_plays(user_id,game_id) values(u,p_game_id) on conflict do nothing;
end; $$;
revoke all on function public.boplox_play(text) from public,anon;
grant execute on function public.boplox_play(text) to authenticated;
create function public.boplox_ratings() returns table(game_id text,likes bigint,dislikes bigint,mine integer,plays bigint)
language sql stable security definer set search_path = '' as $$
 with v as (select game_id,count(*) filter(where value=1) l,count(*) filter(where value=-1) d,
 coalesce(max(value) filter(where user_id=auth.uid()),0)::integer m from public.boplox_votes group by game_id),
 p as (select game_id,count(*) n from public.boplox_plays group by game_id)
 select coalesce(v.game_id,p.game_id),coalesce(v.l,0),coalesce(v.d,0),coalesce(v.m,0),coalesce(p.n,0)
 from v full join p on v.game_id=p.game_id;
$$;
revoke all on function public.boplox_ratings() from public;
grant execute on function public.boplox_ratings() to anon,authenticated;
