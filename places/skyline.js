import {scenery} from './scenery.js';
export function createPlace(){
 const parts=[],route=[],colors=['#58c7b4','#6c9ded','#a18ae8','#e99964','#e8c85c'];
 for(let row=0;row<9;row++)for(let col=0;col<10;col++){
  const i=route.length,x=-27+(row%2?9-col:col)*6,z=-24+row*6,y=.8+i*.085,c=colors[Math.floor(i/10)%colors.length];
  route.push({x,z,y});
  parts.push({p:[x,y-.3,z],s:[3.8,.6,3.8],c,shape:'bevel'});
  parts.push({p:[x,y-.73,z],s:[3.2,.22,3.2],c:'#425779',shape:'bevel',decor:true});
  if(i>0&&i%3===0&&i!==89){
   const shape=['prism','round','bevel'][Math.floor(i/3)%3];
   parts.push({p:[x,y+.34,z],s:[1.15,.68,1.15],c:'#f1ac66',shape});
  }
  if(i%10===0||i===89){
   parts.push({p:[x,y+.015,z],s:[2.7,.025,2.7],c:'#f6df82',decor:true});
   for(const dx of [-1.5,1.5])parts.push({p:[x+dx,y+.38,z-1.5],s:[.16,.76,.16],c:'#f6df82',decor:true});
  }else parts.push({p:[x,y+.015,z],s:[.65,.04,.65],c:'#e3edff',shape:'round',decor:true});
 }
 const {add:deco,lamp}=scenery(parts);
 for(let x=-42;x<=42;x+=7)for(const z of [-37,37]){
  const h=3+(Math.abs(x*7+z)%9);
  deco([x,h/2-1,z],[4,h,4],'#526b90');
  deco([x,h-1,z],[4.3,.28,4.3],'#8ba5c5');
  for(let y=1;y<h-1;y+=2)deco([x,y,z-Math.sign(z)*2.02],[2.5,.35,.04],'#a5c8e9');
 }
 for(const x of [-38,38])for(let z=-24;z<=24;z+=12)lamp(x,z,3);
 let checkpoint=0;
 return {spawn:[route[0].x,route[0].y+.04,route[0].z],ground:{size:100,color:'#d77964',grid:'#be6658'},parts,npcs:[],
  onUpdate(dt,g){
   const next=Math.min(89,checkpoint+1),q=route[next];
   if(checkpoint<89&&Math.hypot(g.pos[0]-q.x,g.pos[2]-q.z)<1.85&&Math.abs(g.pos[1]-q.y)<.22)checkpoint=next;
   const p=route[checkpoint];
   const skipped=route.some((r,i)=>i>checkpoint+1&&Math.hypot(g.pos[0]-r.x,g.pos[2]-r.z)<1.7&&Math.abs(g.pos[1]-r.y)<.18);
   if(skipped||g.pos[1]<Math.max(.12,p.y-4)){g.pos=[p.x,p.y+.08,p.z];g.vel=[0,0,0];g.jump=false;}
   this.status='Skyline · платформа '+(checkpoint+1)+' / 90'+(checkpoint===89?' · Фініш!':'');
  }
 };
}
