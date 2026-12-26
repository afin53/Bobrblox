import {box} from '/web/engine.js';
// A place exports a factory. Positions are centers in world units.
export function createPlace(){
 return {
  spawn:[0,0,8], ground:{size:100,color:'#86ae86',grid:'#759e77'},
  parts:[
   {p:[-5,1,0],s:[2,2,2],c:'#edaa4c'},
   {p:[-5,2.25,0],s:[1,.5,1],c:'#ffd57a'},
   {p:[4,1,0],s:[2,2,2],c:'#598fe8'},
   {p:[4,2.5,0],s:[1,1,1],c:'#8ab6ff'},
   {p:[0,.12,-5],s:[3,.24,3],c:'#e85d61',damage:true},
   {p:[-8,.5,-5],s:[3,1,3],c:'#6489ab'},
   {p:[8,.75,-6],s:[2,1.5,2],c:'#9b81df'}
  ],
  npcs:[{p:[-3,0,-3],color:'#a58be5',radius:2}],
  onEnter(){}, onUpdate(dt,world){}
 };
}
