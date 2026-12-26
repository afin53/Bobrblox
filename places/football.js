import {scenery} from './scenery.js';
export function createPlace(){
 const parts=[],add=(p,s,c,extra={})=>parts.push({p,s,c,...extra});
 const line=(p,s)=>add(p,s,'#edf2dc',{decor:true});
 for(const x of [-16,16]){line([x,.025,0],[.13,.025,48]);add([x*1.045,.45,0],[.22,.9,49],'#547d65');}
 for(const z of [-24,24]){
  line([0,.025,z],[32,.025,.13]);
  for(const x of [-3,3])add([x,1.3,z],[.19,2.6,.19],'#eef3ef');
  add([0,2.6,z],[6.2,.19,.19],'#eef3ef');
  const back=z+Math.sign(z)*1.6;
  for(const x of [-3,3])add([x,1.3,back],[.10,2.6,.10],'#9eafb4',{decor:true});
  for(let x=-3;x<=3;x+=.6)add([x,1.3,back],[.035,2.6,.035],'#aabcbf',{decor:true});
  for(let y=.3;y<2.7;y+=.45)add([0,y,back],[6,.035,.035],'#aabcbf',{decor:true});
  add([0,2.6,back],[6.1,.10,.10],'#9eafb4',{decor:true});
  const inner=z-Math.sign(z)*5;
  line([0,.025,inner],[12,.025,.12]);
  for(const x of [-6,6])line([x,.025,(inner+z)/2],[.12,.025,5]);
 }
 line([0,.025,0],[32,.025,.13]);
 for(let i=0;i<32;i++){let a=i*Math.PI/16;line([Math.sin(a)*4,.028,Math.cos(a)*4],[.32,.025,.32]);}
 for(const x of [-21,21])for(let z=-20;z<=20;z+=8){
  add([x,.7,z],[1.3,1.4,5.5],x<0?'#bd6661':'#577cb9',{shape:'bevel'});
 }
 const {add:deco,lamp}=scenery(parts);
 for(const side of [-1,1]){
  for(let z=-20;z<=20;z+=4){
   for(let row=0;row<3;row++){
    const x=side*(23+row*1.3),y=.35+row*.48;
    deco([x,y,z],[1.25,.48,3.6],row%2?'#c6d4e1':'#9db0c6');
    deco([x,y+.28,z],[.83,.14,2.9],side<0?'#dd7770':'#698fe0');
   }
  }
  for(const z of [-23,23])lamp(side*26,z,6);
 }
 const groundAt=(x,z)=>({color:Math.abs(x)<=16&&Math.abs(z)<=24?(Math.floor((z+24)/4)%2?'#579c67':'#63a970'):'#83ad72',grid:'#589568'});
 return {spawn:[0,0,-12],ground:{size:100,color:'#83ad72',grid:'#779e67'},groundAt,parts,npcs:[],football:true,
  surfaces:[{p:[0,-.07,0],s:[32,.04,48],c:'#61a66e'}],
  onUpdate(dt,game){game.pos[0]=Math.max(-15.5,Math.min(15.5,game.pos[0]));game.pos[2]=Math.max(-23.5,Math.min(23.5,game.pos[2]));}
 };
}
