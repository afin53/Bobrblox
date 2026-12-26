import {box} from './engine.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fresh=()=>({phase:'lobby',ball:[0,.4,0],vel:[0,0],score:[0,0],round:0});
export function stepBall(state,dt){
 const p=state.ball,v=state.vel;
 p[0]+=v[0]*dt;p[2]+=v[1]*dt;
 if(Math.abs(p[0])>15.6){p[0]=Math.sign(p[0])*15.6;v[0]*=-.72;}
 if(Math.abs(p[2])>23.6){
  if(Math.abs(p[0])<2.7)return p[2]>0?0:1;
  p[2]=Math.sign(p[2])*23.6;v[1]*=-.72;
 }
 const friction=Math.exp(-1.15*dt);v[0]*=friction;v[1]*=friction;
 if(Math.hypot(...v)<.04){v[0]=v[1]=0;}
 return null;
}
export class Football{
 constructor(cloud,game){
  this.cloud=cloud;this.game=game;this.state=fresh();this.clock=0;this.wait=0;this.lastPhase='lobby';this.spawnRound=-1;
  if(cloud)cloud.onFootballMessage=(event,p)=>this.message(event,p);
  const button=document.getElementById('footballReady');
  if(button)button.onclick=()=>cloud?.setFootballReady(!cloud.footballReady);
 }
 teamOf(sid){
  const members=[...(this.cloud?.members?.values()||[])].sort((a,b)=>(a.joined||0)-(b.joined||0)||a.sid.localeCompare(b.sid));
  const i=members.findIndex(m=>m.sid===sid);return i<0?null:i%2;
 }
 message(event,p){
  const c=this.cloud;if(!c||!p)return;
  if(event==='football_state'&&p.sid===c.host&&p.sid!==c.sid&&['lobby','playing','finished'].includes(p.state?.phase)){
   const s=p.state;if(!Array.isArray(s.ball)||s.ball.length!==3||!s.ball.every(Number.isFinite)||!Array.isArray(s.vel)||s.vel.length!==2||!s.vel.every(Number.isFinite)||!Array.isArray(s.score)||s.score.length!==2)return;
   this.setState({phase:s.phase,ball:[clamp(s.ball[0],-16,16),.4,clamp(s.ball[2],-24,24)],vel:s.vel.map(v=>clamp(v,-20,20)),score:s.score.map(v=>clamp(Math.floor(Number(v)||0),0,3)),round:Number(s.round)||0});
  }
  if(event==='football_kick'&&c.host===c.sid&&c.members?.has(p.sid))this.hostKick(p.sid);
 }
 setState(s){
  const old=this.state;this.state=s;
  if(s.phase==='finished'&&old.phase!=='finished'){this.awaitReset=true;this.cloud?.setFootballReady(false);}
  if(s.phase==='playing'&&(old.phase!=='playing'||s.round!==old.round))this.spawnTeam(s.round);
 }
 spawnTeam(round){
  const team=this.teamOf(this.cloud?.sid);if(team===null)return;
  const members=[...(this.cloud.members?.values()||[])].sort((a,b)=>(a.joined||0)-(b.joined||0)||a.sid.localeCompare(b.sid));
  const index=members.findIndex(m=>m.sid===this.cloud.sid);
  this.game.pos=[((Math.floor(index/2)%5)-2)*2,0,team===0?-12:12];
  this.game.vel=[0,0,0];this.game.facing=team===0?0:Math.PI;this.spawnRound=round;
 }
 hostKick(sid){
  if(this.state.phase!=='playing'||this.wait>0)return;
  const c=this.cloud,peer=sid===c.sid?{pos:this.game.pos,yaw:this.game.facing}:c.peers.get(sid);
  if(Date.now()-(this.kickTimes?.get(sid)||0)<450)return;
  if(!peer||Math.hypot(peer.pos[0]-this.state.ball[0],peer.pos[2]-this.state.ball[2])>2.5)return;
  const yaw=sid===c.sid?this.game.facing:peer.targetYaw;
  if(!Number.isFinite(yaw))return;
  this.state.vel=[Math.sin(yaw)*13,Math.cos(yaw)*13];
  this.kickTimes ||= new Map();this.kickTimes.set(sid,Date.now());
 }
 kick(){
  const c=this.cloud;if(!c||this.state.phase!=='playing'||Math.hypot(this.game.pos[0]-this.state.ball[0],this.game.pos[2]-this.state.ball[2])>2.5)return;
  const now=Date.now();if(now-(this.lastKick||0)<450)return;this.lastKick=now;
  if(c.host===c.sid)this.hostKick(c.sid);else if(c.ready)c.send(c.room,'football_kick',{sid:c.sid});
 }
 update(dt){
  const c=this.cloud;if(!c)return;
  const members=[...(c.members?.values()||[])],host=c.host===c.sid&&c.ready;
  if(host){
   if(this.awaitReset&&members.some(m=>!m.footballReady))this.awaitReset=false;
   if(members.length<2){if(this.state.phase!=='lobby')this.setState(fresh());}
   else if(this.state.phase!=='playing'&&!this.awaitReset&&members.every(m=>m.footballReady)){
    this.setState({...fresh(),phase:'playing',round:(this.state.round||0)+1});
   }
   if(this.state.phase==='playing'){
    this.wait=Math.max(0,this.wait-dt);
    if(!this.wait){
     const goal=stepBall(this.state,dt);
     if(goal!==null){
      this.state.score[goal]++;this.state.ball=[0,.4,0];this.state.vel=[0,0];this.state.round++;this.wait=1.5;
      if(this.state.score[goal]>=3)this.setState({...this.state,phase:'finished'});
      else this.spawnTeam(this.state.round);
     }
    }
    for(const [sid,t] of this.kickTimes||[])if(Date.now()-t>60000)this.kickTimes.delete(sid);
   }
   this.clock+=dt;if(this.clock>=.1){this.clock=0;c.send(c.room,'football_state',{sid:c.sid,state:this.state});}
  }else if(this.state.phase==='playing'){
   this.state.ball[0]=clamp(this.state.ball[0]+this.state.vel[0]*dt,-15.6,15.6);
   this.state.ball[2]=clamp(this.state.ball[2]+this.state.vel[1]*dt,-23.6,23.6);
  }
  this.ui(members);
 }
 ui(members){
  const panel=document.getElementById('footballLobby'),score=document.getElementById('footballScore');
  if(!panel||!score)return;
  panel.hidden=this.state.phase==='playing';score.hidden=false;
  const team=this.teamOf(this.cloud.sid);
  score.textContent='🔴 '+this.state.score[0]+' : '+this.state.score[1]+' 🔵'+(team===null?'':team===0?' · Червоні':' · Сині');
  document.getElementById('footballCount').textContent=members.length+' гравців · потрібно щонайменше 2';
  const b=document.getElementById('footballReady');b.textContent=this.cloud.footballReady?'Скасувати готовність':'Готовий до матчу';b.disabled=!this.cloud.ready;
  document.getElementById('footballHint').textContent=this.state.phase==='finished'?'Матч завершено. Підтвердь реванш.':'Усі мають натиснути «Готовий до матчу».';
 }
 render(){
  const p=this.state.ball;
  return [box([p[0]+.08,.018,p[2]-.04],[.85,.015,.65],'#416951',{shape:'round'}),box(p,[.8,.8,.8],'#f3f1e4',{shape:'sphere'})];
 }
 stop(){
  if(this.cloud)this.cloud.onFootballMessage=null;
  for(const id of ['footballLobby','footballScore']){const e=document.getElementById(id);if(e)e.hidden=true;}
 }
}
