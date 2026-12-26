export function createPlace(){
 const parts=[],route=[],colors=['#58c7b4','#6c9ded','#a18ae8','#e99964','#e8c85c'];
 for(let row=0;row<9;row++)for(let col=0;col<10;col++){
  const i=route.length,x=-27+(row%2?9-col:col)*6,z=-24+row*6,y=.8+i*.085,c=colors[Math.floor(i/10)%colors.length];
  route.push({x,z,y});
  parts.push({p:[x,y-.3,z],s:[3.8,.6,3.8],c,shape:'bevel'});
  parts.push({p:[x,y-.73,z],s:[3.2,.22,3.2],c:'#425779',shape:'bevel',decor:true});
  if(i%10===0||i===89){
   parts.push({p:[x,y+.015,z],s:[2.7,.025,2.7],c:'#f6df82',decor:true});
   for(const dx of [-1.5,1.5])parts.push({p:[x+dx,y+.38,z-1.5],s:[.16,.76,.16],c:'#f6df82',decor:true});
  }else parts.push({p:[x,y+.015,z],s:[.65,.04,.65],c:'#e3edff',shape:'round',decor:true});
 }
 let checkpoint=0;
 return {spawn:[route[0].x,route[0].y+.04,route[0].z],ground:{size:100,color:'#d77964',grid:'#be6658'},parts,npcs:[],
  onUpdate(dt,g){
   const next=Math.min(89,checkpoint+10),q=route[next];
   if(Math.hypot(g.pos[0]-q.x,g.pos[2]-q.z)<1.9&&g.pos[1]>=q.y-.18){checkpoint=next;}
   const p=route[checkpoint];
   if(g.pos[1]<Math.max(.12,p.y-5)){g.pos=[p.x,p.y+.08,p.z];g.vel=[0,0,0];g.jump=false;}
   this.status='Skyline · чекпойнт '+(checkpoint===89?'90 / 90':(checkpoint+1)+' / 90');
  }
 };
}
