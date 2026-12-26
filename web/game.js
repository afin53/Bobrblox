import {Renderer,box,avatar,defaults,turn,projectPoint} from './engine.js';
import {carModel} from './car-model.js';
import {driveStep,applyImpulse} from './driving.js';
import {Football} from './football.js';
import {PulseArena} from './pulse.js';
function groundTint(a,b){const x=parseInt(a.slice(1),16),y=parseInt((b||a).slice(1),16);return '#'+[16,8,0].map(n=>Math.round(((x>>n)&255)*.75+((y>>n)&255)*.25).toString(16).padStart(2,'0')).join('');}
function shadow(p,place,width=1.65,length=1.12){
 const ground=place.ground||{color:'#86ae86'},x=p[0],z=p[2];
 let y=0,color=place.groundAt?.(x,z)?.color||ground.color;
 for(const b of place.parts||[]){
  const top=b.p[1]+b.s[1]/2;
  if(!b.decor&&!b.damage&&top<=p[1]+.08&&top>y&&Math.abs(x-b.p[0])<b.s[0]/2&&Math.abs(z-b.p[2])<b.s[2]/2){y=top;color=b.c;}
 }
 const height=Math.max(0,p[1]-y),n=parseInt(color.slice(1),16);
 const dark=k=>'#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*k).toString(16).padStart(2,'0')).join('');
 const shift=Math.min(.7,height*.25)+.12,scale=1+Math.min(.4,height*.1);
 return [1,.80,.58].map((v,i)=>box([x+shift,y+.012+i*.004,z-shift*.5],[width*v*scale,.003,length*v*scale],dark([.88,.76,.65][i]),{shape:'round'}));
}
let audio;
function sound(kind){
 try{
  audio ||= new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
  const spec={jump:[310,620,.13],step:[105,75,.045],hurt:[180,65,.22],click:[420,550,.06],chime:[660,990,.25],bell:[440,330,.45],pop:[280,580,.12]}[kind];
  o.type=kind==='hurt'?'sawtooth':'sine';o.frequency.setValueAtTime(spec[0],t);o.frequency.exponentialRampToValueAtTime(spec[1],t+spec[2]);
  g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+spec[2]);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+spec[2]);
 }catch{}
}
export class Game{
 constructor(canvas){this.canvas=canvas;this.renderer=new Renderer(canvas);this.keys=new Set();this.running=false;this.paused=false;
  window.addEventListener('keydown',e=>{if(!this.running||e.target?.matches?.('input,textarea'))return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyV'&&!e.repeat&&!this.paused){
   if(document.pointerLockElement===canvas)document.exitPointerLock();
   else {try{const p=canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch{}}
   return;
  }
  this.keys.add(e.code);if(e.code==='Space'&&!e.repeat&&!this.paused)this.jump=true;if(e.code==='KeyE'&&!e.repeat&&!this.paused)this.interact();if(e.code==='KeyF'&&!e.repeat&&!this.paused)this.football?.kick();if(e.code==='Escape'&&!e.repeat)this.onMenu?.();});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>this.keys.clear());
  document.addEventListener('mousemove',e=>{
   if(document.pointerLockElement!==canvas||!this.running||this.paused)return;
   this.yaw-=e.movementX*.0028;
   this.pitch=Math.max(this.firstPerson?-1.35:.18,Math.min(this.firstPerson?1.35:1.05,this.pitch+e.movementY*.0028));
  });
  canvas.addEventListener('contextmenu',e=>{if(this.running)e.preventDefault();});
  canvas.addEventListener('pointerdown',e=>{if(this.running&&!this.paused){
   if(e.button===2&&e.pointerType==='mouse'){
    e.preventDefault();if(document.pointerLockElement===canvas)return;
    this.rightDrag=true;this.drag=e.clientX;this.dragY=e.clientY;canvas.setPointerCapture(e.pointerId);return;
   }
   if(this.firstPerson&&e.pointerType!=='touch'){this.arena?.fire();return;}this.down=[e.clientX,e.clientY];this.drag=e.clientX;this.dragY=e.clientY;canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(this.drag==null||document.pointerLockElement===canvas)return;this.yaw-=(e.clientX-this.drag)*.006;this.pitch=Math.max(this.firstPerson?-1.35:.18,Math.min(this.firstPerson?1.35:1.05,this.pitch+(e.clientY-this.dragY)*.005));this.drag=e.clientX;this.dragY=e.clientY;});
  canvas.addEventListener('pointerup',e=>{
   if(this.rightDrag){this.rightDrag=false;this.drag=null;this.down=null;return;}
   if(this.firstPerson&&e.pointerType==='touch'&&this.down){
    if(Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<8)this.arena?.fire();
    this.drag=null;this.down=null;return;
   }
   if(this.arena&&this.down&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<6&&this.view){
    const q=projectPoint([this.pos[0],this.pos[1]+1.5,this.pos[2]],this.view,canvas.clientWidth,canvas.clientHeight);
    if(q){const dx=e.clientX-q[0],dy=q[1]-e.clientY;
     if(Math.hypot(dx,dy)>4)this.arena.fire(Math.atan2(dx*Math.cos(this.yaw)-dy*Math.sin(this.yaw),-dx*Math.sin(this.yaw)-dy*Math.cos(this.yaw)));
     else this.arena.fire();}
   }
   if(this.down&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<6&&this.place?.dynamic&&this.view){
    let p=this.network?.body?.p,q=p&&projectPoint(p,this.view,canvas.clientWidth,canvas.clientHeight);
    if(q&&Math.hypot(e.clientX-q[0],e.clientY-q[1])<75){
     let d=p.map((v,i)=>v-this.pos[i]),len=Math.hypot(d[0],d[2])||1;
     this.network.claim(this.pos,[d[0]/len*9,9,d[2]/len*9]);
    }
   }
   this.drag=null;this.down=null;
  });canvas.addEventListener('pointercancel',()=>{this.drag=null;this.rightDrag=false;});
  canvas.addEventListener('wheel',e=>{if(this.running){e.preventDefault();this.distance=Math.max(5,Math.min(15,this.distance+e.deltaY*.012));}},{passive:false});
 }
 start(place,colors,accessories={}){
  this.seat=null;this.sitPose=0;this.firstPerson=!!place.pulse;document.body.classList.toggle('firstPerson',this.firstPerson);this.place=place;this.colors=colors||defaults;this.accessories=accessories;this.pos=[...place.spawn];this.vel=[0,0,0];this.facing=0;this.yaw=.55;this.pitch=this.firstPerson?0:.43;this.distance=8;this.hp=100;this.grounded=false;this.time=0;this.stepTimer=0;this.damageTimer=0;this.jump=false;this.keys.clear();this.paused=false;this.running=true;
  this.car=place.drive?{p:[...place.drive.spawn],yaw:Math.PI,speed:0,driving:false,checkpoint:0,laps:0}:null;
  this.football=place.football?new Football(this.network,this):null;
  this.arena=place.pulse?new PulseArena(this.network,this):null;
  if(this.car){let hash=0;for(const c of this.network?.sid||'')hash=(hash*31+c.charCodeAt(0))>>>0;this.car.p[0]+=(hash%5-2)*2.7;this.pos=[this.car.p[0]+1.7,0,this.car.p[2]+3];}
  const gui=document.querySelector('#placeGui');gui.replaceChildren();gui.hidden=!place.gui;
  if(place.gui){
   const panels=Array.isArray(place.gui.panels)&&place.gui.panels.length?place.gui.panels:[place.gui];
   const anchors={
    'top-left':{left:'12px',top:'76px'},'top-center':{left:'50%',top:'76px',transform:'translateX(-50%)'},
    'top-right':{right:'12px',top:'76px'},'center-left':{left:'12px',top:'50%',transform:'translateY(-50%)'},
    'center':{left:'50%',top:'50%',transform:'translate(-50%,-50%)'},'center-right':{right:'12px',top:'50%',transform:'translateY(-50%)'},
    'bottom-left':{left:'12px',bottom:'20px'},'bottom-center':{left:'50%',bottom:'20px',transform:'translateX(-50%)'},
    'bottom-right':{right:'12px',bottom:'20px'}
   };
   for(const panel of panels){
    const card=document.createElement('section');card.className='placeGuiPanel';
    Object.assign(card.style,anchors[panel.position]||anchors['top-left']);
    card.style.width=Math.max(140,Math.min(520,Number(panel.width)||260))+'px';
    if(Number.isFinite(panel.offsetX))card.style.marginLeft=panel.offsetX+'px';
    if(Number.isFinite(panel.offsetY))card.style.marginTop=panel.offsetY+'px';
    if(panel.title){const title=document.createElement('b');title.textContent=panel.title;card.append(title);}
    if(panel.text){const text=document.createElement('span');text.textContent=panel.text;card.append(text);}
    for(const action of panel.buttons||[]){
     const b=document.createElement('button');b.textContent=action.label;
     b.onclick=()=>{if(!this.running||this.paused)return;if(action.type==='sound')this.playSound(action.sound);if(action.type==='teleport'){this.pos=[...action.to];this.vel=[0,0,0];}};
     card.append(b);
    }
    gui.append(card);
   }
  }
  this.pushClock=0;this.npcs=(place.npcs||[]).map(n=>({...n,base:[...n.p]}));place.onEnter?.(this);this.last=performance.now();sound('click');requestAnimationFrame(t=>this.frame(t));
 }
 stop(){const gui=document.querySelector('#placeGui');gui.hidden=true;gui.replaceChildren();this.resetTouch?.();if(document.pointerLockElement===this.canvas)document.exitPointerLock();document.body.classList.remove('firstPerson');this.running=false;this.football?.stop();this.football=null;this.arena?.stop();this.arena=null;document.getElementById('driveStatus').hidden=true;this.keys.clear();this.resetTouch?.();this.drag=null;}
 pause(v){const gui=document.querySelector('#placeGui');if(this.place?.gui)gui.hidden=v;if(v&&document.pointerLockElement===this.canvas)document.exitPointerLock();this.paused=v;this.keys.clear();this.drag=null;this.rightDrag=false;}
 playSound(kind){if(['click','chime','bell','pop','jump'].includes(kind))sound(kind);}
 nearSeat(){
  return (this.place?.seats||[]).find(s=>Math.hypot(this.pos[0]-s.p[0],this.pos[2]-s.p[2])<=(s.radius||2)&&Math.abs(this.pos[1]-s.p[1])<1);
 }
 interact(){
  if(this.seat){
   const s=this.seat;this.seat=null;this.pos=[s.p[0]+Math.sin(s.yaw)*1.5,s.p[1],s.p[2]+Math.cos(s.yaw)*1.5];
   this.vel=[0,0,0];sound('click');return;
  }
  const seat=this.nearSeat();
  if(seat&&!this.car?.driving){this.seat=seat;this.pos=[...seat.p];this.facing=seat.yaw;this.vel=[0,0,0];this.jump=false;sound('click');return;}
  if(!this.car)return;
  if(this.car.driving){
   const p=[this.car.p[0]+Math.cos(this.car.yaw)*2,0,this.car.p[2]-Math.sin(this.car.yaw)*2];
   if(this.place.parts.some(b=>!b.decor&&!b.damage&&this.overlaps(p,b)))return;
   this.car.driving=false;this.pos=p;this.vel=[0,0,0];
  }else if(Math.hypot(this.pos[0]-this.car.p[0],this.pos[2]-this.car.p[2])<4.5){
   this.car.driving=true;this.pos=[...this.car.p];this.vel=[0,0,0];this.facing=this.car.yaw;this.yaw=this.car.yaw+Math.PI;
  }else return;
  sound('click');this.keys.clear();
 }
 overlaps(p,b){
  return Math.abs(p[0]-b.p[0])<b.s[0]/2+.48 && Math.abs(p[2]-b.p[2])<b.s[2]/2+.35 && p[1]<b.p[1]+b.s[1]/2-.015 && p[1]+2.95>b.p[1]-b.s[1]/2+.015;
 }
 update(dt){
  this.time+=dt;
  const poseTarget=this.seat?1:0;
  this.sitPose+=Math.max(-dt*3.5,Math.min(dt*3.5,poseTarget-this.sitPose));
  if(this.seat){this.facing=this.seat.yaw;this.vel=[0,0,0];return;}
  this.damageTimer=Math.max(0,this.damageTimer-dt);this.pushClock=Math.max(0,this.pushClock-dt);
  let key=k=>this.keys.has(k)||this.touchKeys?.has(k)?1:0,dx=key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft'),dz=key('KeyS')+key('ArrowDown')-key('KeyW')-key('ArrowUp');
  let len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len;}
  if(this.car){
   for(const impact of this.network?.carImpacts?.splice(0)||[]){
    const peer=this.network.peers.get(impact.sid);
    if(peer?.car&&Math.hypot(peer.car.p[0]-this.car.p[0],peer.car.p[2]-this.car.p[2])<8)applyImpulse(this.car,impact.impulse);
   }
  }
  const cars=this.car?[...(this.network?.peers||[])].filter(([,p])=>p.car).map(([sid,p])=>({...p.car,sid})):[];
  const stepCar=input=>driveStep(this.car,dt,input,this.place,cars,(sid,impulse)=>this.network?.sendImpact(sid,impulse));
  if(this.car?.driving){
   stepCar({throttle:key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown'),steer:key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')});
   this.pos=[...this.car.p];this.facing=this.car.yaw;
   const target=this.car.yaw+Math.PI,delta=Math.atan2(Math.sin(target-this.yaw),Math.cos(target-this.yaw));
   this.yaw+=delta*Math.min(1,dt*4);return;
  }
  if(this.car&&(Math.abs(this.car.speed||0)>.02||Math.abs(this.car.side||0)>.02||cars.length))stepCar({throttle:0,steer:0});
  let x=dx*Math.cos(this.yaw)+dz*Math.sin(this.yaw),z=-dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw);
  // Acceleration and friction are time based, leaving a short stopping slide.
  let speed=5.4,accel=len?12:5.5;
  for(const [i,v] of [[0,x*speed],[2,z*speed]]){let d=v-this.vel[i],step=accel*dt;this.vel[i]+=Math.max(-step,Math.min(step,d));}
  if(this.firstPerson)this.facing=this.yaw+Math.PI;
  else if(len){let aim=Math.atan2(x,z),diff=Math.atan2(Math.sin(aim-this.facing),Math.cos(aim-this.facing));this.facing+=diff*Math.min(1,dt*14);}
  if(this.jump&&this.grounded){this.vel[1]=8;this.grounded=false;sound('jump');}this.jump=false;
  this.vel[1]-=20*dt;
  const parts=this.place.parts||[];
  for(const axis of [0,2]){
   let p=[...this.pos];p[axis]+=this.vel[axis]*dt;
   const body=this.network?.body,dim=this.place.dynamic?.s;
   const hit=body&&dim&&Math.abs(p[0]-body.p[0])<dim[0]/2+.42&&Math.abs(p[2]-body.p[2])<dim[2]/2+.35&&p[1]<body.p[1]+dim[1]/2&&p[1]+2.8>body.p[1]-dim[1]/2;
   if(hit){if(!this.pushClock){let impulse=[0,2.8,0];impulse[axis]=Math.sign(this.vel[axis])*6;this.network.claim(this.pos,impulse);this.pushClock=.35;}this.vel[axis]=0;}
   else if(parts.some(b=>!b.damage&&!b.decor&&this.overlaps(p,b)))this.vel[axis]=0;else this.pos=p;
  }
  let oldY=this.pos[1],ny=oldY+this.vel[1]*dt;this.grounded=false;
  if(ny<=0){ny=0;this.vel[1]=0;this.grounded=true;}
  for(const b of parts){
   if(b.damage||b.decor)continue;
   if(Math.abs(this.pos[0]-b.p[0])>=b.s[0]/2+.46||Math.abs(this.pos[2]-b.p[2])>=b.s[2]/2+.34)continue;
   let top=b.p[1]+b.s[1]/2,bot=b.p[1]-b.s[1]/2;
   if(this.vel[1]<=0&&oldY>=top-.04&&ny<=top){ny=top;this.vel[1]=0;this.grounded=true;}
   else if(this.vel[1]>0&&oldY+2.95<=bot+.03&&ny+2.95>=bot){ny=bot-2.95;this.vel[1]=0;}
  }
  this.pos[1]=ny;let limit=(this.place.ground?.size||100)/2-1;this.pos[0]=Math.max(-limit,Math.min(limit,this.pos[0]));this.pos[2]=Math.max(-limit,Math.min(limit,this.pos[2]));
  if(this.grounded&&Math.hypot(this.vel[0],this.vel[2])>1){this.stepTimer-=dt;if(this.stepTimer<=0){sound('step');this.stepTimer=.32;}}
  if(parts.some(b=>b.damage&&Math.abs(this.pos[0]-b.p[0])<b.s[0]/2+.35&&Math.abs(this.pos[2]-b.p[2])<b.s[2]/2+.3&&this.pos[1]<b.p[1]+b.s[1]/2+.15)&&this.damageTimer<=0){this.hp-=25;this.damageTimer=.65;sound('hurt');}
  if(this.hp<=0){this.pos=[...this.place.spawn];this.vel=[0,0,0];this.hp=100;this.damageTimer=1;}
  this.place.onUpdate?.(dt,this);
 }
 render(){
  const [x,y,z]=this.pos,blocks=[],ground=this.place.ground||{color:'#86ae86',grid:'#759e77',size:100},tile=4,half=ground.size/2;
  let gx=Math.floor(x/tile)*tile,gz=Math.floor(z/tile)*tile;
  blocks.push(box([0,-.26,0],[ground.size,.3,ground.size],ground.color));
  blocks.push(...(this.place.surfaces||[]));
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
   let xx=gx+i*tile+tile/2,zz=gz+j*tile+tile/2;
   if(Math.abs(xx)>half||Math.abs(zz)>half)continue;
   const tileGround=this.place.groundAt?.(xx,zz)||ground;
   blocks.push(box([xx,-.105,zz],[tile,.2,tile],((i+j)%2===0?tileGround.color:groundTint(tileGround.color,tileGround.grid))));
  }
  const clouds=this.place.clouds??[[-17,12,-24],[8,15,-27],[27,11,-8],[-28,14,8]].map(p=>({p,scale:1,c:'#e4f2ff'}));
  for(const cloud of clouds){
   const [cx,cy,cz]=cloud.p,k=cloud.scale,c=cloud.c;
   blocks.push(box([cx,cy,cz],[6*k,k,2.6*k],c,{shape:'bevel'}),
    box([cx-k,cy+.75*k,cz],[2.6*k,1.1*k,2.3*k],c,{shape:'bevel'}),
    box([cx+1.5*k,cy+.48*k,cz],[2*k,.8*k,2*k],c,{shape:'bevel'}));
  }
  blocks.push(...(this.place.parts||[]).filter(b=>!b.hidden&&(!b.decor||!this.place.viewDistance||Math.hypot(b.p[0]-x,b.p[2]-z)<=this.place.viewDistance)));
  const status=document.getElementById('driveStatus');
  if(this.arena||this.place.status){status.hidden=false;const msg=this.arena?'Мішені й теги · '+this.arena.score:this.place.status;if(status.textContent!==msg)status.textContent=msg;}
  if(this.place.seats?.length&&(this.seat||this.nearSeat())){
   status.hidden=false;status.textContent=this.seat?'E · встати':'E · сісти на лавку';
  }else if(!this.arena&&!this.place.status&&!this.car)status.hidden=true;
  for(const n of this.npcs){
   let nx=n.base[0]+Math.sin(this.time*.65)*n.radius,nz=n.base[2]+Math.cos(this.time*.65)*n.radius*.5,p=[nx,n.base[1],nz];
   blocks.push(...shadow(p,this.place));
   blocks.push(...turn(avatar(p,{...defaults,torso:n.color},this.time*5,.5,n.accessories||{}),p,Math.atan2(Math.cos(this.time*.65),-Math.sin(this.time*.65)*.5)));
  }
  if(!this.car?.driving)blocks.push(...shadow(this.pos,this.place));
  if(this.car)blocks.push(...shadow(this.car.p,this.place,2.5,4.8),carModel(this.car.p,this.car.yaw));
  if(this.car){
   const q=this.place.drive.checkpoints[this.car.checkpoint];
   blocks.push(box([q[0],.035,q[2]],[5,.025,5],'#f2c550',{shape:'round'}));
   for(const dx of [-3,3])blocks.push(box([q[0]+dx,1.3,q[2]],[.35,2.6,.35],'#f2c550',{shape:'bevel'}));
   const status=document.getElementById('driveStatus');status.hidden=false;
   const near=Math.hypot(this.pos[0]-this.car.p[0],this.pos[2]-this.car.p[2])<4.5;
   const msg='Кола '+this.car.laps+' · Точка '+(this.car.checkpoint+1)+'/'+this.place.drive.checkpoints.length+
    (this.car.driving?' · '+Math.round(Math.abs(this.car.speed)*3.6)+' км/год · E вийти':near?' · E сісти':'');
   if(status.textContent!==msg)status.textContent=msg;
  }
  let speed=Math.min(1,Math.hypot(this.vel[0],this.vel[2])/5.4);
  for(const peer of this.network?.peers.values()||[]){
   if(peer.car)blocks.push(...shadow(peer.car.p,this.place,2.5,4.8),carModel(peer.car.p,peer.car.yaw));
   if(!peer.car?.driving){const team=this.football?.teamOf(peer.sid),colors=team==null?peer.colors||defaults:{...(peer.colors||defaults),torso:team===0?'#ef6a64':'#5b9df4'};blocks.push(...shadow(peer.pos,this.place));blocks.push(...turn(avatar(peer.pos,colors,this.time*10,peer.speed,peer.accessories,peer.sitPose||0),peer.pos,peer.yaw));}
  }
  if(this.place.dynamic&&this.network?.body)blocks.push(box(this.network.body.p,this.place.dynamic.s,this.place.dynamic.c,{shape:'bevel'}));
  if(this.football)blocks.push(...this.football.render());
  if(this.arena)blocks.push(...this.arena.render());
  const team=this.football?.teamOf(this.network?.sid),colors=team==null?this.colors:{...this.colors,torso:team===0?'#ef6a64':'#5b9df4'};
  if(!this.car?.driving&&!this.firstPerson)blocks.push(...turn(avatar(this.pos,colors,this.time*10,speed,this.accessories,this.sitPose),this.pos,this.facing));
  let d=this.distance,cp=Math.cos(this.pitch),eye=[x+Math.sin(this.yaw)*d*cp,y+1.65+Math.sin(this.pitch)*d,z+Math.cos(this.yaw)*d*cp];
  if(this.firstPerson){
   const eye=[x,y+1.65,z],cp=Math.cos(this.pitch);
   this.view={eye,target:[x-Math.sin(this.yaw)*cp,y+1.65-Math.sin(this.pitch),z-Math.cos(this.yaw)*cp],fov:68};
  }else this.view={eye,target:[x,y+1.55,z],fov:58};
  this.renderer.draw(blocks,this.view);
  const labels=document.getElementById('playerLabels');
  if(labels){
   const peers=[...(this.network?.peers.values()||[])];
   if(labels.children.length!==peers.length)labels.replaceChildren(...peers.map(()=>document.createElement('span')));
   peers.forEach((p,i)=>{
    const el=labels.children[i],q=projectPoint([p.pos[0],p.pos[1]+3.5,p.pos[2]],this.view,this.canvas.clientWidth,this.canvas.clientHeight);
    el.textContent=p.name||'Player';el.hidden=!q||q[0]<0||q[0]>this.canvas.clientWidth||q[1]<0||q[1]>this.canvas.clientHeight;
    if(q)el.style.transform='translate('+q[0]+'px,'+q[1]+'px) translate(-50%,-100%)';
   });
  }
  document.getElementById('hp').textContent=this.hp;
 }
 frame(t){if(!this.running)return;let dt=Math.min(.04,(t-this.last)/1000);this.last=t;if(!this.paused){this.update(dt);this.arena?.update(dt);}this.football?.update(dt);this.network?.tick(dt,this);this.render();requestAnimationFrame(n=>this.frame(n));}
}
