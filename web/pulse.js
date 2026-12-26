import {box} from './engine.js';
const colors=['#65e4c7','#b89bff','#ffb65d'];
export class PulseArena{
 constructor(cloud,game){this.cloud=cloud;this.game=game;this.shots=[];this.sent=new Map();this.score=0;this.serial=0;
  if(cloud)cloud.onPulseMessage=(event,p)=>this.message(event,p);
 }
 fire(aim=this.game.facing){
  const now=Date.now();if(now-(this.lastFire||0)<500)return;this.lastFire=now;
  const g=this.game,y=aim,pitch=g.firstPerson?g.pitch:0,p=[g.pos[0]+Math.sin(y)*.85,g.pos[1]+1.55,g.pos[2]+Math.cos(y)*.85];
  const shot={id:++this.serial,p,dir:[Math.sin(y)*Math.cos(pitch),Math.cos(y)*Math.cos(pitch)],vy:-Math.sin(pitch),color:colors[this.serial%3],sid:this.cloud?.sid};
  this.add(shot);this.sent.set(shot.id,now);
  if(this.cloud?.ready)this.cloud.send(this.cloud.room,'pulse_fire',shot);
 }
 add(s){this.shots.push({...s,p:[...s.p],life:1.2});if(this.shots.length>60)this.shots.shift();}
 message(event,s){
  const c=this.cloud;if(!c||!s||s.sid===c.sid||!c.members?.has(s.sid))return;
  if(event==='pulse_fire'&&Array.isArray(s.p)&&s.p.length===3&&s.p.every(n=>Number.isFinite(n)&&Math.abs(n)<60)&&Array.isArray(s.dir)&&s.dir.length===2&&s.dir.every(n=>Number.isFinite(n)&&Math.abs(n)<=1)&&Number.isInteger(s.id)){
   this.remoteTimes ||= new Map();const now=Date.now();if(now-(this.remoteTimes.get(s.sid)||0)<350)return;
   this.remoteTimes.set(s.sid,now);this.add({...s,vy:Number.isFinite(s.vy)&&Math.abs(s.vy)<=1?s.vy:0,color:colors[Math.abs(s.id)%3]});
  }
  if(event==='pulse_tag'&&s.to===c.sid&&this.sent.has(s.id)&&Date.now()-this.sent.get(s.id)<1800){this.score++;this.sent.delete(s.id);}
 }
 update(dt){
  const g=this.game,c=this.cloud;
  for(const target of g.place.targets){if(target.respawn>0){target.respawn-=dt;if(target.respawn<=0)target.orb.hidden=false;}}
  this.shots=this.shots.filter(s=>{
   s.life-=dt;const old=[...s.p];s.p[0]+=s.dir[0]*15*dt;s.p[2]+=s.dir[1]*15*dt;s.p[1]+=(s.vy||0)*15*dt;
   if(s.life<=0||Math.abs(s.p[0])>17.7||Math.abs(s.p[2])>17.7)return false;
   if((g.place.parts||[]).some(b=>!b.decor&&s.p.every((n,i)=>Math.abs(n-b.p[i])<b.s[i]/2)))return false;
   const near=p=>Math.hypot(s.p[0]-p[0],s.p[1]-p[1],s.p[2]-p[2])<.85;
   if(s.sid===c?.sid){
    for(const t of g.place.targets)if(t.respawn<=0&&near(t.p)){t.respawn=2;t.orb.hidden=true;this.score++;return false;}
   }else if(near([g.pos[0],g.pos[1]+1.5,g.pos[2]])){
    g.pos=[...g.place.spawn];g.vel=[0,0,0];
    if(c?.ready)c.send(c.room,'pulse_tag',{sid:c.sid,to:s.sid,id:s.id});return false;
   }
   return true;
  });
  for(const [id,t] of this.sent)if(Date.now()-t>2000)this.sent.delete(id);
 }
 render(){
  return this.shots.flatMap(s=>[box(s.p,[.36,.36,.36],s.color,{shape:'sphere'}),
   box([s.p[0]-s.dir[0]*.32,s.p[1],s.p[2]-s.dir[1]*.32],[.19,.19,.19],s.color,{shape:'sphere'})]);
 }
 stop(){if(this.cloud)this.cloud.onPulseMessage=null;}
}
