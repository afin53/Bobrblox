import {scenery} from './scenery.js';
export function createPlace(){
 const parts=[];
 const add=(p,s,c,shape='bevel',decor=false)=>parts.push({p,s,c,shape,decor});
 for(let x=-12;x<=12;x+=6)for(let z=-12;z<=6;z+=6){
  if(Math.abs(x)<3&&z===6)continue;
  add([x,1,z],[.65,2,.65],'#9e6947');
  add([x,1.95,z],[1.7,.38,.45],'#af7950','bevel',true);
  add([x,2.65,z],[2.8,1.5,2.8],'#48a96b');
  add([x-.15,3.65,z],[2.1,.8,2.1],'#78ce86','bevel',true);
  add([x+.15,4.1,z],[1.15,.38,1.15],'#9dde92','bevel',true);
 }
 const {flower,lamp}=scenery(parts);
 for(let x=-16;x<=16;x+=2)for(const z of [-16,9])flower(x,z,Math.round(x)%4?'#ef86ac':'#f1c95f');
 for(const x of [-16,16])for(const z of [-12,0,10])lamp(x,z,2.6);
 return {spawn:[0,0,10],ground:{size:100,color:'#83b887',grid:'#75a77a'},parts,npcs:[{p:[3,0,3],color:'#ef9b60',radius:2}]};
}
