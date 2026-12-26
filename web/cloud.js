import {access,deviceId,banMessage} from './moderation.js';
import {filterText,hasProfanity} from './profanity.js';
import {SUPABASE_URL,SUPABASE_KEY} from './supabase-config.js';
import {createClient} from './vendor/supabase.js';
import {defaults,palette,accessoryNames} from './engine.js';
export const configured=!!(SUPABASE_URL&&SUPABASE_KEY);
const cleanColors=c=>Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,palette.includes(c?.[k])?c[k]:v]));
export const cleanAccessories=a=>Object.fromEntries(Object.keys(accessoryNames).map(k=>[k,!!a?.[k]]));
export class Cloud {
 constructor(clientOverride=undefined){
  this.client=clientOverride!==undefined?clientOverride:(configured?createClient(SUPABASE_URL,SUPABASE_KEY):null);
  this.sid=crypto.randomUUID();this.joined=Date.now();this.lobbyPlayers=[];this.peers=new Map();this.status=configured?'connecting':'offline';
  this.room=null;this.lobby=null;this.body=null;this.owner=null;this.host=null;this.epoch=0;this.ready=false;this.carImpacts=[];this.impactTimes=new Map();
 }
 async init(){
  if(!this.client)return null;
  const {data,error}=await this.client.auth.getSession();if(error)throw error;
  if(!data.session)return null;
  try{await this.ensureAccess();}catch(e){await this.client.auth.signOut();throw e;}return this.profile();
 }
 async ensureAccess(){
  const until=await access(this.client);
  if(until){const e=Error(banMessage(until));e.banned=until;throw e;}
 }
 async profile(){
  const {data,error}=await this.client.from('boplox_profiles').select('username,colors,accessories').single();
  if(error)throw error;return {username:data.username,colors:cleanColors(data.colors),accessories:cleanAccessories(data.accessories)};
 }
 async auth(mode,{email,password,username,captchaToken}){
  const auth=this.client.auth;
  username=String(username||'').trim();
  if(!/^[A-Za-z0-9_А-Яа-яІіЇїЄєҐґ]{3,20}$/.test(username))throw Error('Логін має містити 3–20 літер, цифр або _.');
  if(mode==='register'&&hasProfanity(username))throw Error('Обери інший логін без образливих слів.');
  let result;
  if(mode==='register'){
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(username.toLowerCase()));
   const id=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
   result=await auth.signUp({email:id+'@accounts.boplox.invalid',password,options:{data:{username},captchaToken}});
  }else{
   const {data,error}=await this.client.functions.invoke('boplox-login',{body:{username,password}});
   if(error||!data?.access_token||!data?.refresh_token)throw Error('Неправильний логін або пароль чи забагато спроб.');
   result=await auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
  }
  if(result.error)throw result.error;
  if(!result.data.session)return {confirm:true};
  try{await this.ensureAccess();}catch(e){await auth.signOut();throw e;}
  return {user:await this.profile()};
 }
 async save(colors,accessories){
  const {data:{user}}=await this.client.auth.getUser();
  if(!user)throw Error('Увійди в акаунт');
  const {error}=await this.client.from('boplox_profiles').update({colors:cleanColors(colors),accessories:cleanAccessories(accessories)}).eq('id',user.id);
  if(error)throw error;
 }
 async logout(){await this.disconnect();const {error}=await this.client.auth.signOut();if(error)throw error;}
 async disconnect(){
  const channels=[this.room,this.lobby].filter(Boolean);this.room=null;this.lobby=null;this.ready=false;this.peers.clear();this.lobbyPlayers=[];this.status='offline';this.notify();
  await Promise.all(channels.map(c=>this.client.removeChannel(c)));
 }
 notify(){this.onChange?.();}
 async connect(profile,place=null){
  if(!this.client||!profile)return;
  this.profileData=profile;this.placeId=place;
  if(this.lobby){await this.lobby.track(this.presence());return;}
  this.status='connecting';this.notify();
  const ch=this.client.channel('boplox:lobby',{config:{private:true,presence:{key:this.sid}}});
  this.lobby=ch;
  ch.on('presence',{event:'sync'},()=>{
   if(this.lobby!==ch)return;
   this.lobbyPlayers=Object.values(ch.presenceState()).flat();this.notify();
  }).subscribe(async status=>{
   if(this.lobby!==ch)return;
   if(status==='SUBSCRIBED'){this.status='online';await ch.track(this.presence());}
   else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){this.status='offline';this.lobbyPlayers=[];}
   this.notify();
  });
 }
 presence(){return {sid:this.sid,joined:this.joined,name:this.profileData?.username||'Player',colors:cleanColors(this.profileData?.colors),accessories:cleanAccessories(this.profileData?.accessories),place:this.placeId,footballReady:!!this.footballReady};}
 async setFootballReady(value){this.footballReady=!!value;if(this.room)await this.room.track(this.presence());}
 async setProfile(profile){this.profileData=profile;if(this.lobby)await this.lobby.track(this.presence());if(this.room)await this.room.track(this.presence());}
 send(ch,event,payload){if(ch)ch.send({type:'broadcast',event,payload}).catch(()=>{});}
 async enter(id,profile,body=null){
  await this.exit();this.placeId=id;this.initBody(body);
  if(!this.client||!profile)return;
  this.profileData=profile;if(this.lobby)await this.lobby.track(this.presence());
  this.epoch=0;this.owner=null;this.host=null;this.peers.clear();this.ready=false;this.syncClock=0;this.syncBusy=false;this.syncWarned=false;
  const ch=this.client.channel('boplox:room:'+id,{config:{private:true,broadcast:{self:false},presence:{key:this.sid}}});
  this.room=ch;
  ch.on('presence',{event:'sync'},()=>{
   if(this.room!==ch)return;
   const state=Object.values(ch.presenceState()).flat().filter(p=>typeof p.sid==='string'&&p.sid.length<80);
   const old=this.host;this.members=new Map(state.map(p=>[p.sid,p]));
   for(const sid of this.peers.keys())if(!this.members.has(sid)||sid===this.sid)this.peers.delete(sid);
   this.host=[...this.members.values()].sort((a,b)=>(Number(a.joined)||0)-(Number(b.joined)||0)||a.sid.localeCompare(b.sid))[0]?.sid||null;
   if(this.ready&&this.host===this.sid&&(old!==this.host||!this.members.has(this.owner)))this.grant(this.sid,this.body);
   else if(this.ready&&this.host===this.sid&&this.body)this.send(ch,'grant',this.grantData());
   this.notify();
  });
  ch.on('broadcast',{event:'move'},({payload:p})=>{
   if(this.room!==ch||!p||p.sid===this.sid||!this.members?.has(p.sid)||!vec(p.p)||!Number.isFinite(p.yaw))return;
   const m=this.members.get(p.sid),old=this.peers.get(p.sid);
   const car=p.car&&vec(p.car.p)&&Number.isFinite(p.car.yaw)?{p:[...p.car.p],yaw:p.car.yaw,driving:!!p.car.driving,speed:Math.max(-12,Math.min(25,Number(p.car.speed)||0)),side:Math.max(-12,Math.min(12,Number(p.car.side)||0))}:null;
   const carTarget=car?{...car}:null;
   if(car&&old?.car){car.p=[...old.car.p];car.yaw=old.car.yaw;}
   this.peers.set(p.sid,{...m,car,carTarget,colors:cleanColors(m.colors),accessories:cleanAccessories(m.accessories),target:p.p,pos:old?.pos||[...p.p],yaw:old?.yaw??p.yaw,targetYaw:p.yaw,sitTarget:Math.max(0,Math.min(1,Number(p.sit)||0)),sitPose:old?.sitPose||0,speed:Math.max(0,Math.min(1,Number(p.speed)||0))});
  });
  ch.on('broadcast',{event:'impact'},({payload:p})=>{
   if(this.room!==ch||!p||p.to!==this.sid||!this.members?.has(p.sid)||!Array.isArray(p.impulse)||p.impulse.length!==2||!p.impulse.every(n=>Number.isFinite(n)&&Math.abs(n)<=15))return;
   const now=Date.now();if(now-(this.impactTimes.get(p.sid)||0)<250)return;
   this.impactTimes.set(p.sid,now);this.carImpacts.push({sid:p.sid,impulse:p.impulse});if(this.carImpacts.length>20)this.carImpacts.shift();
  });
  for(const event of ['football_state','football_kick'])ch.on('broadcast',{event},({payload:p})=>{
   if(this.room===ch&&p&&this.members?.has(p.sid))this.onFootballMessage?.(event,p);
  });
  for(const event of ['pulse_fire','pulse_tag'])ch.on('broadcast',{event},({payload:p})=>{
   if(this.room===ch&&p&&this.members?.has(p.sid))this.onPulseMessage?.(event,p);
  });
  ch.on('broadcast',{event:'claim'},({payload:p})=>{
   if(this.room!==ch||this.host!==this.sid||!this.body||!this.members?.has(p?.sid)||!vec(p?.pos)||!vec(p?.impulse))return;
   const pos=p.sid===this.sid?this.localPos:this.peers.get(p.sid)?.target;
   if(!pos||dist(pos,this.body.p)>12)return;
   this.grant(p.sid,{p:[...this.body.p],v:p.impulse.map(v=>Math.max(-12,Math.min(12,v)))});
  });
  ch.on('broadcast',{event:'grant'},({payload:p})=>{
   if(this.room===ch&&p?.host===this.host&&p.epoch>=this.epoch&&vec(p?.p)&&vec(p?.v)&&this.members?.has(p.owner)){
    if(p.epoch===this.epoch&&this.owner)return;
    this.epoch=p.epoch;this.owner=p.owner;this.body={p:[...p.p],v:[...p.v]};this.notify();
   }
  });
  ch.on('broadcast',{event:'body'},({payload:p})=>{
   if(this.room!==ch||!p||p.sid!==this.owner||p.epoch!==this.epoch||!vec(p.p)||!vec(p.v))return;
   if(this.owner!==this.sid)this.body={p:[...p.p],v:[...p.v]};
  });
  ch.subscribe(async status=>{
   if(this.room!==ch)return;
   if(status==='SUBSCRIBED'){
    this.ready=true;await ch.track(this.presence());
    if(this.host===this.sid&&!this.owner)this.grant(this.sid,this.body);
    this.notify();
   }else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){this.ready=false;this.peers.clear();this.notify();}
  });
 }
 initBody(body){this.initial=body?{p:[...body.p],v:[...body.v],s:body.s,c:body.c}:null;this.body=this.initial?{p:[...body.p],v:[...body.v]}:null;
  if(this.ready&&this.host===this.sid&&this.body)this.grant(this.sid,this.body);
 }
 grantData(){return {host:this.sid,owner:this.owner,epoch:this.epoch,p:this.body.p,v:this.body.v};}
 grant(owner,body){
  if(!this.initial||this.host!==this.sid)return;
  this.body=body?{p:[...body.p],v:[...body.v]}:{p:[...this.initial.p],v:[...this.initial.v]};
  this.owner=owner;this.epoch++;this.send(this.room,'grant',this.grantData());this.notify();
 }
 claim(pos,impulse){
  if(!this.body||dist(pos,this.body.p)>12)return;
  if(!this.room){this.body.v=impulse;return;}
  if(!this.ready)return;
  if(this.host===this.sid)this.grant(this.sid,{p:this.body.p,v:impulse});
  else this.send(this.room,'claim',{sid:this.sid,pos,impulse});
 }
 async chat(text){
  text=String(text).trim().slice(0,160);
  if(!text||!this.room||!this.ready)return {status:'offline'};
  const {data,error}=await this.client.rpc('boplox_chat_submit',{p_room:'boplox:room:'+this.placeId,p_text:text,p_device:deviceId()});
  if(error)return {status:'error'};
  if(data.status==='banned')this.onBan?.(data.until);
  if(data.status==='ok')this.pollAt=0;
  return data;
 }
 async pollChat(){
  const room=this.room,id=this.placeId;if(!room||!this.ready||!id||this.polling)return;
  this.polling=true;
  try{
   const {data,error}=await this.client.from('boplox_chat_messages').select('id,name,text').eq('room','boplox:room:'+id).order('created_at',{ascending:false}).limit(40);
   if(error||this.room!==room)return;
   this.chatSeen ||= new Set();
   for(const row of data.reverse())if(!this.chatSeen.has(row.id)){
    this.chatSeen.add(row.id);this.onChat?.({name:filterText(row.name),text:filterText(row.text)});
   }
   if(this.chatSeen.size>400)this.chatSeen=new Set([...this.chatSeen].slice(-200));
  }finally{this.polling=false;}
 }
 sendImpact(sid,impulse){if(this.room&&this.ready&&this.members?.has(sid))this.send(this.room,'impact',{sid:this.sid,to:sid,impulse});}
 tick(dt,game){
  this.localPos=game.pos;
  if(this.room&&this.ready){
   const now=Date.now();
   if(now>=(this.pollAt||0)){this.pollAt=now+2000;this.pollChat().catch(()=>{});}
   if(now>=(this.accessAt||0)){this.accessAt=now+30000;access(this.client).then(until=>{if(until&&this.room)this.onBan?.(until);}).catch(()=>{});}
  }
  for(const peer of this.peers.values()){
   const k=1-Math.exp(-dt*12);peer.pos=peer.pos.map((v,i)=>v+(peer.target[i]-v)*k);
   peer.sitPose+=(peer.sitTarget-peer.sitPose)*k;
   const d=Math.atan2(Math.sin(peer.targetYaw-peer.yaw),Math.cos(peer.targetYaw-peer.yaw));peer.yaw+=d*k;
   if(peer.car&&peer.carTarget){peer.car.p=peer.car.p.map((v,i)=>v+(peer.carTarget.p[i]-v)*k);
    const d=Math.atan2(Math.sin(peer.carTarget.yaw-peer.car.yaw),Math.cos(peer.carTarget.yaw-peer.car.yaw));peer.car.yaw+=d*k;}
  }
  if(this.initial&&this.body&&(!this.room||this.owner===this.sid))stepBody(this.body,dt,this.initial.s,game.place.parts||[]);
  if(!this.room||!this.ready)return;
  // Player movement is checked by the Supabase RPC; Realtime is no longer trusted as the source of positions.
  this.syncClock=(this.syncClock||0)+dt;
  if(this.syncClock>=.14&&!this.syncBusy){
   this.syncClock=0;this.syncBusy=true;
   const room=this.room;
   this.client.rpc('boplox_world_sync',{
    p_world:this.placeId,p_sid:this.sid,p_device:deviceId(),p_pos:game.pos,
    p_yaw:game.facing,p_sit:game.sitPose||0,p_driving:!!game.car?.driving,p_reset:false
   }).then(({data,error})=>{
    if(error){if(!this.syncWarned){this.syncWarned=true;console.warn('Boplox server movement validation:',error.message);}return;}
    if(this.room!==room||!data)return;
    if(data.status==='correct'&&Array.isArray(data.self?.p)){
     game.pos=[...data.self.p];game.vel=[0,0,0];
    }
    if(Array.isArray(data.peers)){
     const active=new Set();
     for(const p of data.peers){
      if(!p||typeof p.sid!=='string'||p.sid===this.sid||!vec(p.p)||!Number.isFinite(p.yaw))continue;
      active.add(p.sid);
      const old=this.peers.get(p.sid);
      const car=p.car&&vec(p.car.p)&&Number.isFinite(p.car.yaw)?{...p.car,p:[...p.car.p]}:null;
      this.peers.set(p.sid,{
       ...p,car,carTarget:car?{...car,p:[...car.p]}:null,
       colors:cleanColors(p.colors),accessories:cleanAccessories(p.accessories),
       target:[...p.p],pos:old?.pos||[...p.p],yaw:old?.yaw??p.yaw,targetYaw:p.yaw,
       sitTarget:Math.max(0,Math.min(1,Number(p.sit)||0)),sitPose:old?.sitPose||0,
       speed:Math.max(0,Math.min(1,Number(p.speed)||0))
      });
     }
     for(const sid of this.peers.keys())if(!active.has(sid))this.peers.delete(sid);
    }
    this.notify();
   }).catch(error=>{
    if(!this.syncWarned){this.syncWarned=true;console.warn('Boplox server movement validation:',error.message);}
   }).finally(()=>{if(this.room===room)this.syncBusy=false;});
  }
  this.grantClock=(this.grantClock||0)+dt;
  if(this.host===this.sid&&this.body&&this.grantClock>=1){this.grantClock=0;this.send(this.room,'grant',this.grantData());}
  if(this.initial&&this.body&&this.owner===this.sid)this.send(this.room,'body',{sid:this.sid,epoch:this.epoch,...this.body});
 }
 async exit(){
  this.chatSeen=new Set();this.pollAt=0;this.accessAt=0;const ch=this.room;this.room=null;this.ready=false;this.footballReady=false;this.peers.clear();this.carImpacts=[];this.impactTimes.clear();this.members=new Map();this.owner=null;this.host=null;this.body=null;this.initial=null;this.placeId=null;this.syncBusy=false;this.syncClock=0;
  if(ch)await this.client.removeChannel(ch);
  if(this.lobby)await this.lobby.track(this.presence());this.notify();
 }
}
function vec(v){return Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<1000);}
function dist(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]));}
export function stepBody(b,dt,size,parts=[]){
 const half=size.map(v=>v/2);
 b.v[1]-=20*dt;
 for(const axis of [0,2]){
  const old=b.p[axis];b.p[axis]+=b.v[axis]*dt;
  if(parts.some(o=>!o.damage&&!o.decor&&o.p.every((v,i)=>Math.abs(b.p[i]-v)<half[i]+o.s[i]/2))){
   b.p[axis]=old;b.v[axis]*=-.55;
  }
 }
 const oldY=b.p[1];b.p[1]+=b.v[1]*dt;
 let floor=half[1];
 for(const o of parts){
  if(o.damage||o.decor||Math.abs(b.p[0]-o.p[0])>=half[0]+o.s[0]/2||Math.abs(b.p[2]-o.p[2])>=half[2]+o.s[2]/2)continue;
  const top=o.p[1]+o.s[1]/2+half[1],bottom=o.p[1]-o.s[1]/2-half[1];
  if(b.v[1]<=0&&oldY>=top-.03&&b.p[1]<=top)floor=Math.max(floor,top);
  else if(b.v[1]>0&&oldY<=bottom+.03&&b.p[1]>=bottom){b.p[1]=bottom;b.v[1]*=-.5;}
 }
 if(b.p[1]<floor){b.p[1]=floor;b.v[1]=Math.abs(b.v[1])*.5;if(b.v[1]<.4)b.v[1]=0;
  b.v[0]*=Math.exp(-2*dt);b.v[2]*=Math.exp(-2*dt);}
 for(const i of [0,2])if(Math.abs(b.p[i])>48){b.p[i]=Math.sign(b.p[i])*48;b.v[i]*=-.6;}
}
