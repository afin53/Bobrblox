export function createPlace(){
 const colors=['#ef6964','#f49b49','#eac64d','#59bd85','#589be6','#9a83dc'];
 const parts=[];
 for(let i=0;i<12;i++)parts.push({p:[Math.sin(i*1.4)*2,i*.48,5-i*2.5],s:[2.3,.5,1.9],c:colors[i%6]});
 return {spawn:[0,1,8],ground:{size:100,color:'#d1a0c7',grid:'#bc8db5'},parts,npcs:[]};
}
