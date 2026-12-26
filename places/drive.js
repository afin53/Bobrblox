import {scenery} from './scenery.js';
export function createPlace(){
 const parts=[],add=(p,s,c,extra={})=>parts.push({p,s,c,shape:'bevel',...extra});
 const road=(x,z)=>(Math.abs(Math.abs(x)-28)<5&&Math.abs(z)<=33)||(Math.abs(Math.abs(z)-28)<5&&Math.abs(x)<=33)||(Math.abs(x)<5&&z>=-28&&z<=15);
 const groundAt=(x,z)=>road(x,z)?{color:'#465364',grid:'#3d4958'}:{color:'#83ad72',grid:'#779e67'};
 for(let i=-24;i<=24;i+=4){
  for(const x of [-28,28])add([x,.012,i],[.12,.018,1.7],'#e7d995',{decor:true});
  for(const z of [-28,28])add([i,.012,z],[1.7,.018,.12],'#e7d995',{decor:true});
 }
 for(let z=-24;z<12;z+=4)add([0,.012,z],[.12,.018,1.7],'#e7d995',{decor:true});
 for(const x of [-38,38])for(let z=-38;z<=38;z+=8){
  add([x,1,z],[.5,2,.5],'#936442');add([x,2.8,z],[2.8,2.2,2.8],'#58a871');
  add([x,3.9,z],[1.9,.8,1.9],'#78c981',{decor:true});
 }
 for(const x of [-15,15])for(const z of [-13,0,13]){
  add([x,1.4,z],[4,2.8,5],'#c08761');add([x,2.9,z],[4.4,.35,5.4],'#794c46',{decor:true});
  add([x,1.7,z+2.52],[2,1,.06],'#8ac5dc',{decor:true});
 }
 for(const x of [-5,5]){add([x,2,-22],[.45,4,.45],'#e8a64e');}
 add([0,4,-22],[10,.65,.65],'#e8a64e');
 const {add:deco,lamp,flower}=scenery(parts);
 for(const x of [-21,21])for(let z=-19;z<=19;z+=9.5)lamp(x,z,3.4);
 for(const x of [-15,15])for(const z of [-13,0,13]){
  for(const dx of [-1.35,1.35])deco([x+dx,1.8,z+2.55],[.62,.75,.07],'#91c8da');
  for(const dx of [-1.4,0,1.4])flower(x+dx,z+3.25,'#f4c66d');
 }
 const surfaces=[...[-28,28].map(x=>({p:[x,-.07,0],s:[10,.04,66],c:'#465364'})),
  ...[-28,28].map(z=>({p:[0,-.07,z],s:[66,.04,10],c:'#465364'})),
  {p:[0,-.07,-6.5],s:[10,.04,43],c:'#465364'}];
 return {spawn:[2,0,11],ground:{size:100,color:'#83ad72',grid:'#779e67'},groundAt,surfaces,parts,npcs:[],
  drive:{spawn:[0,0,6],checkpoints:[[0,0,-28],[28,0,-28],[28,0,28],[-28,0,28],[-28,0,-28],[0,0,-20]]}};
}
