import {scenery} from './scenery.js';
export function createPlace(){
 const parts=[],add=(p,s,c,extra={})=>parts.push({p,s,c,shape:'bevel',...extra});
 for(const x of [-18,18])add([x,1.4,0],[.5,2.8,36],'#5368a0');
 for(const z of [-18,18])add([0,1.4,z],[36,2.8,.5],'#5368a0');
 for(const [x,z] of [[-10,-10],[10,-10],[-10,10],[10,10],[0,-6],[0,6]]){
  add([x,1,z],[3,2,3],'#747bc3');
  add([x,2.05,z],[2.8,.13,2.8],'#a7b4ef',{decor:true});
  for(const dx of [-.8,.8])add([x+dx,1,z+1.51],[.25,1.2,.04],'#5ee1d0',{decor:true});
 }
 const {add:deco,lamp}=scenery(parts);
 for(const x of [-19,19])for(const z of [-15,-5,5,15]){
  lamp(x,z,4.5);
  deco([x,3.5,z],[.18,1.4,1.05],x<0?'#6be1cd':'#b89bff');
 }
 for(const z of [-17.7,17.7])for(let x=-14;x<=14;x+=2)
  deco([x,2.5,z],[1.25,.16,.12],'#65e4c7');
 const targets=[[-13,0,-2],[13,0,2],[-2,0,13],[2,0,-13]].map(p=>{
  const base={p:[p[0],.12,p[2]],s:[1.5,.24,1.5],c:'#455b88',decor:true,shape:'round'};
  const orb={p:[p[0],1.1,p[2]],s:[.85,.85,.85],c:'#65e4c7',decor:true,shape:'sphere'};
  parts.push(base,orb);return {p:[p[0],1.1,p[2]],orb,respawn:0};
 });
 const groundAt=(x,z)=>({color:(Math.floor((x+18)/4)+Math.floor((z+18)/4))%2?'#6177ac':'#7186bb',grid:'#52689d'});
 return {spawn:[0,0,15],ground:{size:100,color:'#6177ac',grid:'#52689d'},groundAt,parts,npcs:[],pulse:true,targets,
  onUpdate(dt,g){g.pos[0]=Math.max(-17,Math.min(17,g.pos[0]));g.pos[2]=Math.max(-17,Math.min(17,g.pos[2]));}
 };
}
