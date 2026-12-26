create table boplox_private.moderation_secret (secret text not null);
insert into boplox_private.moderation_secret values (gen_random_uuid()::text || gen_random_uuid()::text);
create table boplox_private.moderation_bans (
 kind text not null, key text not null, until_at timestamptz not null,
 primary key(kind,key)
);
create table boplox_private.moderation_strikes (
 user_id uuid primary key references auth.users(id) on delete cascade,
 hits integer not null, first_at timestamptz not null
);
alter table boplox_private.moderation_secret enable row level security;
alter table boplox_private.moderation_bans enable row level security;
alter table boplox_private.moderation_strikes enable row level security;
revoke all on boplox_private.moderation_secret,boplox_private.moderation_bans,boplox_private.moderation_strikes from public,anon,authenticated;
create function boplox_private.ip_key() returns text language plpgsql stable security definer set search_path='' as $$
declare h text; a inet; s text;
begin
 h := split_part(coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb->>'x-forwarded-for',',',1);
 if h is null or length(trim(h))=0 then return null; end if;
 begin a:=trim(h)::inet; exception when others then return null; end;
 select secret into s from boplox_private.moderation_secret limit 1;
 return encode(sha256(convert_to(s||':'||host(a),'UTF8')),'hex');
end; $$;
create function boplox_private.ban_until(p_device uuid default null) returns timestamptz
language sql stable security definer set search_path='' as $$
 select max(until_at) from boplox_private.moderation_bans
 where until_at>now() and ((kind='user' and key=auth.uid()::text)
 or (kind='device' and key=p_device::text)
 or (kind='ip' and key=boplox_private.ip_key()));
$$;
create function boplox_private.request_allowed() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and boplox_private.ban_until(null) is null;
$$;
revoke all on function boplox_private.ip_key(),boplox_private.ban_until(uuid),boplox_private.request_allowed() from public;
grant execute on function boplox_private.request_allowed() to authenticated;
create function public.boplox_access(p_device uuid) returns timestamptz
language sql stable security definer set search_path='' as $$
 select boplox_private.ban_until(p_device);
$$;
revoke all on function public.boplox_access(uuid) from public,anon;
grant execute on function public.boplox_access(uuid) to authenticated;
create table public.boplox_chat_messages (
 id uuid primary key default gen_random_uuid(),
 room text not null, name text not null, text text not null,
 created_at timestamptz not null default now()
);
create index on public.boplox_chat_messages(room,created_at desc);
alter table public.boplox_chat_messages enable row level security;
revoke all on public.boplox_chat_messages from anon,authenticated;
grant select on public.boplox_chat_messages to authenticated;
create policy boplox_chat_read on public.boplox_chat_messages for select to authenticated using (boplox_private.request_allowed());
create policy boplox_realtime_ban on realtime.messages as restrictive for all to authenticated
 using (boplox_private.request_allowed()) with check (boplox_private.request_allowed());
create function public.boplox_chat_submit(p_room text,p_text text,p_device uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); until_time timestamptz; n integer; first_time timestamptz;
 t text; c text; ip text; uname text; msg public.boplox_chat_messages;
begin
 if u is null or p_device is null then return jsonb_build_object('status','login'); end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 until_time:=boplox_private.ban_until(p_device);
 if until_time is not null then return jsonb_build_object('status','banned','until',until_time); end if;
 if p_room is null or p_room !~ '^boplox:room:[a-z0-9-]{1,80}$' or p_text is null or char_length(trim(p_text)) not between 1 and 160 then
  return jsonb_build_object('status','invalid');
 end if;
 t:=lower(trim(p_text));
 t:=regexp_replace(t,'[​-‏⁠﻿]','','g');
 c:=translate(t,'aceiopxykmtbh','асеіорхукмтвн');
 if t ~ '(^|[^[:alnum:]_])(fuck|shit|bitch|cunt|motherfuck|asshole|bullshit|dickhead|bastard)'
 or c ~ '(^|[^[:alnum:]_])(по|на|за|ви|вы|до|про|пере)?(хуй|хуя|хуе|хує|хуї|хую|пизд|пізд|пизж|піжд|ебать|ебан|ебл|ебуч|ебал|ебаш|ебат|їбат|їбан|їбл|їбу|бляд|блят|бляц|сука|суки|мудак|мудил|довбойоб|довбоїб|гандон|срака|сраки|пошелнах|пішовнах)' then
  select hits,first_at into n,first_time from boplox_private.moderation_strikes where user_id=u;
  if n is null or first_time<now()-interval '7 days' then n:=0;first_time:=now(); end if;
  n:=n+1;
  insert into boplox_private.moderation_strikes(user_id,hits,first_at) values(u,n,first_time)
  on conflict(user_id) do update set hits=excluded.hits,first_at=excluded.first_at;
  if n>=2 then
   until_time:=now()+interval '7 days';ip:=boplox_private.ip_key();
   insert into boplox_private.moderation_bans(kind,key,until_at)
   select v.kind,v.key,until_time from (values ('user',u::text),('device',p_device::text),('ip',ip)) v(kind,key) where v.key is not null
   on conflict(kind,key) do update set until_at=greatest(boplox_private.moderation_bans.until_at,excluded.until_at);
   delete from boplox_private.moderation_strikes where user_id=u;
   return jsonb_build_object('status','banned','until',until_time);
  end if;
  return jsonb_build_object('status','warning');
 end if;
 if exists(select 1 from public.boplox_chat_messages where room=p_room and created_at>now()-interval '1 second' and name=(select username from public.boplox_profiles where id=u)) then
  return jsonb_build_object('status','rate');
 end if;
 select username into uname from public.boplox_profiles where id=u;
 if uname is null then return jsonb_build_object('status','login'); end if;
 insert into public.boplox_chat_messages(room,name,text) values(p_room,uname,trim(p_text)) returning * into msg;
 delete from public.boplox_chat_messages where created_at<now()-interval '1 day';
 return jsonb_build_object('status','ok','id',msg.id);
end; $$;
revoke all on function public.boplox_chat_submit(text,text,uuid) from public,anon;
grant execute on function public.boplox_chat_submit(text,text,uuid) to authenticated;
