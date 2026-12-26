import {scenery} from './scenery.js';
export function createPlace(){
 const parts=[],gems=[];
 for(let i=0;i<24;i++){
  const a=i*2.399963,r=5+Math.sqrt(i/24)*25,x=Math.cos(a)*r,z=Math.sin(a)*r,y=i%3===0?1.2:0;
  if(y)parts.push({p:[x,y/2,z],s:[3,y,3],c:'#697fc1',shape:'bevel'});
  const gem={p:[x,y+.55,z],s:[.65,1.05,.65],c:i%2?'#65e4c7':'#b89bff',shape:'prism',decor:true};
  parts.push(gem);gems.push(gem);
 }
 const {add:deco,lamp,flower,tree}=scenery(parts);
 for(let a=0;a<24;a++){
  const t=a*Math.PI/12,x=Math.cos(t)*39,z=Math.sin(t)*39;
  if(a%3===0)lamp(x,z,3);else tree(x,z);
 }
 for(let i=0;i<16;i++){
  const a=i*2.39996,x=Math.cos(a)*34,z=Math.sin(a)*34;
  flower(x,z,i%2?'#bba1fa':'#65e4c7');
 }
 let count=0,reset=0;
 return {spawn:[0,0,0],ground:{size:100,color:'#82b39a',grid:'#729d86'},parts,npcs:[],
  onUpdate(dt,g){
   for(const gem of gems)if(!gem.hidden&&Math.hypot(g.pos[0]-gem.p[0],g.pos[2]-gem.p[2])<1&&Math.abs(g.pos[1]+.6-gem.p[1])<1.3){gem.hidden=true;count++;}
   if(count===gems.length){reset+=dt;if(reset>4){for(const gem of gems)gem.hidden=false;count=0;reset=0;}}
   this.status='Кристали · '+count+' / '+gems.length;
  }
 };
}
