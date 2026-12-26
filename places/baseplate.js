import {scenery} from './scenery.js';
// A small, editable model showcase.
export function createPlace(){
 const parts=[];
 const model=(p,s,c)=>parts.push({p,s,c,shape:'bevel'});
 const stud=(p,c)=>parts.push({p,s:[.43,.16,.43],c,shape:'round',decor:true});
 model([-5,1,0],[2.4,2,2.4],'#edaa4c');
 model([4,1,0],[2.4,2,2.4],'#598fe8');
 model([4,2.5,0],[1.2,1,1.2],'#8ab6ff');
 for(const x of [-5.65,-4.35])for(const z of [-.65,.65])stud([x,2.08,z],'#ffd57a');
 for(const x of [3.7,4.3])for(const z of [-.3,.3])stud([x,3.08,z],'#aacaff');
 parts.push({p:[0,.12,-5],s:[3,.24,3],c:'#e85d61',damage:true,shape:'bevel'});
 model([-8,.5,-5],[3,1,3],'#6489ab');
 model([8,.75,-6],[2,1.5,2],'#9b81df');
 for(const x of [7.5,8.5])for(const z of [-6.5,-5.5])stud([x,1.58,z],'#b9a6fa');
 const {add:deco,lamp,flower}=scenery(parts);
 for(const x of [-12,12])for(const z of [-10,0,10])lamp(x,z,3);
 for(let x=-10;x<=10;x+=2)flower(x,-10,'#e8a1cb');
 return {
  spawn:[0,0,8],ground:{size:100,color:'#86ae86',grid:'#759e77'},parts,
  npcs:[{p:[-3,0,-3],color:'#a58be5',radius:2,accessories:{cap:true}}],
  onEnter(){},onUpdate(dt,world){}
 };
}
