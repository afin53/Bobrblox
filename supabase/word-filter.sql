-- Validate new or changed profile names. Existing profiles are left untouched.
create or replace function boplox_private.check_profile_name_language()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  n text := lower(new.username);
  c text;
begin
  c := translate(n, 'aceiopxykmtbh', 'асеіорхукмтвн');
  if c ~ '^(по|на|за|ви|вы|до|про|пере)?(хуй|хуя|хуе|хує|хуї|хую|пизд|пізд|пизж|піжд|ебать|ебан|ебл|ебуч|ебал|ебаш|ебат|їбат|їбан|їбл|їбу|бляд|блят|бляц|сука|суки|мудак|мудил|довбойоб|довбоїб|гандон|срака|сраки|пошелнах|пішовнах)'
     or n ~ '^(fuck|shit|bitch|cunt|motherfuck|asshole|bullshit|dickhead|bastard)' then
    raise exception 'Username contains prohibited language' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function boplox_private.check_profile_name_language() from public;
create trigger boplox_profile_name_language
before insert or update of username on public.boplox_profiles
for each row execute function boplox_private.check_profile_name_language();
