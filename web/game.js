import {Renderer,box,avatar,defaults,turn,projectPoint} from './engine.js';
function groundTint(a,b){const x=parseInt(a.slice(1),16),y=parseInt((b||a).slice(1),16);return '#'+[16,8,0].map(n=>Math.round(((x>>n)&255)*.75+((y>>n)&255)*.25).toString(16).padStart(2,'0')).join('');}
let audio;
function sound(kind){
 try{
  audio ||= new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
  const spec={jump:[310,620,.13],step:[105,75,.045],hurt:[180,65,.22],click:[420,550,.06]}[kind];
  o.type=kind==='hurt'?'sawtooth':'sine';o.frequency.setValueAtTime(spec[0],t);o.frequency.exponentialRampToValueAtTime(spec[1],t+spec[2]);
  g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+spec[2]);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+spec[2]);
 }catch{}
}
export class Game{
 constructor(canvas){this.canvas=canvas;this.renderer=new Renderer(canvas);this.keys=new Set();this.running=false;this.paused=false;
  window.addEventListener('keydown',e=>{if(!this.running)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();this.keys.add(e.code);if(e.code==='Space'&&!e.repeat&&!this.paused)this.jump=true;if(e.code==='Escape'&&!e.repeat)this.onMenu?.();});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>this.keys.clear());
  canvas.addEventListener('pointerdown',e=>{if(this.running&&!this.paused){this.down=[e.clientX,e.clientY];this.drag=e.clientX;this.dragY=e.clientY;canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(this.drag==null)return;this.yaw-=(e.clientX-this.drag)*.006;this.pitch=Math.max(.18,Math.min(1.05,this.pitch+(e.clientY-this.dragY)*.005));this.drag=e.clientX;this.dragY=e.clientY;});
  canvas.addEventListener('pointerup',e=>{
   if(this.down&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<6&&this.place?.dynamic&&this.view){
    let p=this.network?.body?.p,q=p&&projectPoint(p,this.view,canvas.clientWidth,canvas.clientHeight);
    if(q&&Math.hypot(e.clientX-q[0],e.clientY-q[1])<75){
     let d=p.map((v,i)=>v-this.pos[i]),len=Math.hypot(d[0],d[2])||1;
     this.network.claim(this.pos,[d[0]/len*9,9,d[2]/len*9]);
    }
   }
   this.drag=null;this.down=null;
  });canvas.addEventListener('pointercancel',()=>this.drag=null);
  canvas.addEventListener('wheel',e=>{if(this.running){e.preventDefault();this.distance=Math.max(5,Math.min(15,this.distance+e.deltaY*.012));}},{passive:false});
 }
 start(place,colors,accessories={}){
  this.place=place;this.colors=colors||defaults;this.accessories=accessories;this.pos=[...place.spawn];this.vel=[0,0,0];this.facing=0;this.yaw=.55;this.pitch=.43;this.distance=8;this.hp=100;this.grounded=false;this.time=0;this.stepTimer=0;this.damageTimer=0;this.jump=false;this.keys.clear();this.paused=false;this.running=true;
  this.npcs=(place.npcs||[]).map(n=>({...n,base:[...n.p]}));place.onEnter?.(this);this.last=performance.now();sound('click');requestAnimationFrame(t=>this.frame(t));
 }
 stop(){this.running=false;this.keys.clear();this.drag=null;}
 pause(v){this.paused=v;this.keys.clear();this.drag=null;}
 overlaps(p,b){
  return Math.abs(p[0]-b.p[0])<b.s[0]/2+.48 && Math.abs(p[2]-b.p[2])<b.s[2]/2+.35 && p[1]<b.p[1]+b.s[1]/2-.015 && p[1]+2.95>b.p[1]-b.s[1]/2+.015;
 }
 update(dt){
  this.time+=dt;this.damageTimer=Math.max(0,this.damageTimer-dt);
  let key=k=>this.keys.has(k)?1:0,dx=key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft'),dz=key('KeyS')+key('ArrowDown')-key('KeyW')-key('ArrowUp');
  let len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len;}
  let x=dx*Math.cos(this.yaw)+dz*Math.sin(this.yaw),z=-dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw);
  // Acceleration and friction are time based, leaving a short stopping slide.
  let speed=5.4,accel=len?12:5.5;
  for(const [i,v] of [[0,x*speed],[2,z*speed]]){let d=v-this.vel[i],step=accel*dt;this.vel[i]+=Math.max(-step,Math.min(step,d));}
  if(len){let aim=Math.atan2(x,z),diff=Math.atan2(Math.sin(aim-this.facing),Math.cos(aim-this.facing));this.facing+=diff*Math.min(1,dt*14);}
  if(this.jump&&this.grounded){this.vel[1]=8;this.grounded=false;sound('jump');}this.jump=false;
  this.vel[1]-=20*dt;
  const parts=this.place.parts||[];
  for(const axis of [0,2]){
   let p=[...this.pos];p[axis]+=this.vel[axis]*dt;
   if(parts.some(b=>!b.damage&&!b.decor&&this.overlaps(p,b)))this.vel[axis]=0;else this.pos=p;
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
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
   let xx=gx+i*tile+tile/2,zz=gz+j*tile+tile/2;
   if(Math.abs(xx)>half||Math.abs(zz)>half)continue;
   blocks.push(box([xx,-.105,zz],[tile,.2,tile],((i+j)%2===0?ground.color:groundTint(ground.color,ground.grid))));
  }
  // Layered clouds give the horizon depth.
  for(const [cx,cy,cz] of [[-17,12,-24],[8,15,-27],[27,11,-8],[-28,14,8]]){
   blocks.push(box([cx,cy,cz],[6,1,2.6],'#e4f2ff',{shape:'bevel'}),
    box([cx-1,cy+.75,cz],[2.6,1.1,2.3],'#f3f8ff',{shape:'bevel'}),
    box([cx+1.5,cy+.48,cz],[2, .8,2],'#eff7ff',{shape:'bevel'}));
  }
  blocks.push(...(this.place.parts||[]));
  for(const n of this.npcs){
   let nx=n.base[0]+Math.sin(this.time*.65)*n.radius,nz=n.base[2]+Math.cos(this.time*.65)*n.radius*.5,p=[nx,n.base[1],nz];
   blocks.push(box([nx,.015,nz],[1.5,.015,1.1],'#536e59'));
   blocks.push(...turn(avatar(p,{...defaults,torso:n.color},this.time*5,.5,n.accessories||{}),p,Math.atan2(Math.cos(this.time*.65),-Math.sin(this.time*.65)*.5)));
  }
  blocks.push(box([x,y+.018,z],[1.65,.018,1.12],'#526b57'));
  let speed=Math.min(1,Math.hypot(this.vel[0],this.vel[2])/5.4);
  for(const peer of this.network?.peers.values()||[]){
   blocks.push(...turn(avatar(peer.pos,peer.colors||defaults,this.time*10,peer.speed,peer.accessories),peer.pos,peer.yaw));
  }
  if(this.place.dynamic&&this.network?.body)blocks.push(box(this.network.body.p,this.place.dynamic.s,this.place.dynamic.c,{shape:'bevel'}));
  blocks.push(...turn(avatar(this.pos,this.colors,this.time*10,speed,this.accessories),this.pos,this.facing));
  let d=this.distance,cp=Math.cos(this.pitch),eye=[x+Math.sin(this.yaw)*d*cp,y+1.65+Math.sin(this.pitch)*d,z+Math.cos(this.yaw)*d*cp];
  this.view={eye,target:[x,y+1.55,z],fov:58};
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
 frame(t){if(!this.running)return;let dt=Math.min(.04,(t-this.last)/1000);this.last=t;if(!this.paused)this.update(dt);this.network?.tick(dt,this);this.render();requestAnimationFrame(n=>this.frame(n));}
}
