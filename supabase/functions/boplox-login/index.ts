import {createClient} from 'npm:@supabase/supabase-js@2.121.0';
const url=Deno.env.get('SUPABASE_URL')!;
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const publicKey=Deno.env.get('SUPABASE_ANON_KEY') || JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default;
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=createClient(url,secret,options);
const allowed=new Set(['https://afin53.github.io','http://localhost:8000','http://localhost:8765']);
const encoder=new TextEncoder();
const hmacKey=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
async function hashIp(ip:string){
 const bytes=await crypto.subtle.sign('HMAC',hmacKey,encoder.encode(ip));
 return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function smallBody(req:Request){
 const reader=req.body?.getReader();if(!reader)throw Error('body');
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;
  if(size>2048){await reader.cancel();throw Error('body');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 return JSON.parse(new TextDecoder().decode(bytes));
}
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',
  'Access-Control-Allow-Origin':allowed.has(origin)?origin:'https://afin53.github.io',
  'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods':'POST, OPTIONS'};
 const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST'||(origin&&!allowed.has(origin)))return reply(403,{error:'Forbidden'});
 try{
  const {username,password}=await smallBody(req);
  if(typeof username!=='string'||typeof password!=='string'||password.length<8||password.length>128||
   !/^[A-Za-z0-9_А-Яа-яІіЇїЄєҐґ]{3,20}$/.test(username))return reply(401,{error:'Invalid credentials'});
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
  const {data:lookup,error:lookupError}=await admin.rpc('boplox_login_lookup',{p_username:username,p_ip_hash:await hashIp(ip)});
  if(lookupError)return reply(503,{error:'Login unavailable'});
  if(!lookup?.allowed)return reply(429,{error:'Too many attempts'});
  // Always perform password verification, including for unknown usernames.
  const email=lookup.email || 'unknown@invalid.boplox.example';
  const client=createClient(url,publicKey,options);
  const {data,error}=await client.auth.signInWithPassword({email,password});
  if(!lookup.email||error||!data.session)return reply(401,{error:'Invalid credentials'});
  return reply(200,{access_token:data.session.access_token,refresh_token:data.session.refresh_token});
 }catch{return reply(400,{error:'Invalid request'});}
});
