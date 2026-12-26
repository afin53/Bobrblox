import {carVertices as verts,carFaces} from './car-data.js';
import {box} from './engine.js';
const polys=[];
for(const [a,b,c,color] of carFaces){
 const p=verts[a],u=verts[b].map((v,i)=>v-p[i]),v=verts[c].map((n,i)=>n-p[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
 if(len>1e-8)polys.push([[a,b,c],n.map(x=>x/len),color]);
}
const mesh={verts,polys};
export function carModel(p,yaw){return box(p,[5,3,5],'#ffffff',{mesh,ry:yaw});}
