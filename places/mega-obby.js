export function createPlace(){
 const parts=[],route=[],colors=['#58c7b4','#6c9ded','#a18ae8','#e99964','#e8c85c','#ef6a75'];
 const rows=10,cols=12,spacing=7.3;
 for(let row=0;row<rows;row++){
  for(let col=0;col<cols;col++){
   const step=row*cols+(row%2?cols-1-col:col);
   const x=-40+(row%2?cols-1-col:col)*spacing;
   const z=-40+row*8.7;
   const y=1+Math.floor(step/10)*.48;
   const c=colors[Math.floor(step/10)%colors.length];
   route.push({x,y,z});
   parts.push({p:[x,y-.35,z],s:[4.7,.7,4.7],c,shape:'bevel'});
   parts.push({p:[x,y-.76,z],s:[3.8,.12,3.8],c:'#34435a',decor:true});
   if(step%5===2&&step<rows*cols-1){
    parts.push({p:[x,y+.55,z],s:[.55,1.1,3.3],c:'#f4a45f',shape:'round'});
   }
   if(step%12===0||step===rows*cols-1){
    const arch='#f6df82';
    for(const dx of [-1.8,1.8])parts.push({p:[x+dx,y+1.05,z],s:[.24,2.1,.24],c:arch,decor:true});
    parts.push({p:[x,y+2.05,z],s:[3.9,.24,.24],c:arch,decor:true});
    parts.push({p:[x,y+.04,z],s:[3.5,.08,3.5],c:'#ffffff',decor:true});
   }
  }
 }
 // A few optional side platforms and moving-looking decorative markers.
 for(let i=0;i<8;i++){
  const r=route[12+i*13];
  parts.push({p:[r.x+(i%2?5:-5),r.y-.1,r.z],s:[2.5,.45,2.5],c:'#f6c945',shape:'round'});
  parts.push({p:[r.x+(i%2?5:-5),r.y+.55,r.z],s:[.25,1.1,.25],c:'#eaf2ff',decor:true});
 }
 let checkpoint=0;
 return {
  spawn:[route[0].x,route[0].y+.42,route[0].z],
  ground:{size:100,color:'#26364d',grid:'#344b67'},
  parts,npcs:[],
  gui:{title:'MEGA OBBY',text:'120 платформ · 10 зон · 10 чекпойнтів. Дійди до золотого фінішу!',position:'top-left',buttons:[{label:'На старт',type:'teleport',to:[route[0].x,route[0].y+.42,route[0].z]}]},
  onUpdate(dt,g){
   const next=Math.min(route.length-1,checkpoint+1),q=route[next];
   if(checkpoint<route.length-1&&Math.hypot(g.pos[0]-q.x,g.pos[2]-q.z)<2.15&&Math.abs(g.pos[1]-q.y)<1.1)checkpoint=next;
   const p=route[checkpoint];
   if(g.pos[1]<Math.max(-2,p.y-5)){
    g.pos=[p.x,p.y+.42,p.z];g.vel=[0,0,0];g.jump=false;
   }
   this.status='MEGA OBBY · '+(checkpoint+1)+' / '+route.length+(checkpoint===route.length-1?' · ФІНІШ!':' · Чекпойнт '+(Math.floor(checkpoint/12)+1));
  }
 };
}
