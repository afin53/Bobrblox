export function createPlace(){
 const parts=[];
 for(let x=-12;x<=12;x+=6)for(let z=-12;z<=6;z+=6){
  if(Math.abs(x)<3&&z===6)continue;
  parts.push({p:[x,1,z],s:[.65,2,.65],c:'#9e6947'},
   {p:[x,2.8,z],s:[2.7,2,2.7],c:'#48a96b'},
   {p:[x,4,z],s:[1.8,.7,1.8],c:'#78ce86'});
 }
 return {spawn:[0,0,10],ground:{size:100,color:'#83b887',grid:'#75a77a'},parts,npcs:[{p:[3,0,3],color:'#ef9b60',radius:2}]};
}
