-- Server-only lookup and rate limit for username/password sign-in.
create table if not exists boplox_private.login_attempts (
  ip_hash text not null,
  bucket bigint not null,
  attempts integer not null default 1,
  primary key (ip_hash, bucket)
);
alter table boplox_private.login_attempts enable row level security;
revoke all on boplox_private.login_attempts from public, anon, authenticated;
create or replace function public.boplox_login_lookup(p_username text, p_ip_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  n integer;
  b bigint := floor(extract(epoch from now()) / 300)::bigint;
  address text;
begin
  if p_ip_hash !~ '^[0-9a-f]{64}$' or p_username is null or length(p_username) > 20 then
    return jsonb_build_object('allowed', false);
  end if;
  insert into boplox_private.login_attempts as c (ip_hash, bucket, attempts)
    values (p_ip_hash, b, 1)
    on conflict (ip_hash, bucket) do update set attempts = c.attempts + 1
    returning attempts into n;
  if random() < 0.01 then
    delete from boplox_private.login_attempts where bucket < b - 288;
  end if;
  if n > 30 then return jsonb_build_object('allowed', false); end if;
  select u.email into address
    from public.boplox_profiles p join auth.users u on u.id = p.id
    where lower(p.username) = lower(p_username) limit 1;
  return jsonb_build_object('allowed', true, 'email', address);
end;
$$;
revoke all on function public.boplox_login_lookup(text,text) from public, anon, authenticated;
grant execute on function public.boplox_login_lookup(text,text) to service_role;
