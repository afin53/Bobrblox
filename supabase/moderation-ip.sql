create or replace function boplox_private.ip_key() returns text language plpgsql stable security definer set search_path='' as $$
declare h text; a inet; s text;
begin
 h := split_part(coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb->>'x-forwarded-for',',',1);
 if h is null or length(trim(h))=0 then return null; end if;
 begin a:=trim(h)::inet; exception when others then return null; end;
 if a <<= inet '10.0.0.0/8' or a <<= inet '172.16.0.0/12' or a <<= inet '192.168.0.0/16'
 or a <<= inet '127.0.0.0/8' or a <<= inet '169.254.0.0/16' or a <<= inet '0.0.0.0/8'
 or a <<= inet '100.64.0.0/10' or a <<= inet 'fc00::/7' or a <<= inet 'fe80::/10' or a=inet '::1' then return null; end if;
 select secret into s from boplox_private.moderation_secret limit 1;
 return encode(sha256(convert_to(s||':'||host(a),'UTF8')),'hex');
end; $$;
