create or replace function public.boplox_chat_submit(p_room text,p_text text,p_device uuid) returns jsonb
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
 t:=regexp_replace(t,'([[:alpha:]])[._*\-]+([[:alpha:]])','\1\2','g');
 t:=regexp_replace(t,'([[:alpha:]])[._*\-]+([[:alpha:]])','\1\2','g');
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

create function boplox_private.guard_banned_write() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and not boplox_private.request_allowed() then raise exception 'Account blocked'; end if;
 return new;
end; $$;
revoke all on function boplox_private.guard_banned_write() from public;
create trigger boplox_guard_places before insert on public.boplox_public_places for each row execute function boplox_private.guard_banned_write();
create trigger boplox_guard_votes before insert or update on public.boplox_votes for each row execute function boplox_private.guard_banned_write();
create trigger boplox_guard_plays before insert on public.boplox_plays for each row execute function boplox_private.guard_banned_write();
