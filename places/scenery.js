// Decorative objects never participate in collision.
export function scenery(parts){
 const add=(p,s,c,shape='bevel')=>parts.push({p,s,c,shape,decor:true});
 const lamp=(x,z,h=3)=>{
  add([x,.13,z],[.75,.26,.75],'#526680');
  add([x,h/2,z],[.15,h,.15],'#607b95');
  add([x,h,z],[.58,.55,.58],'#ffe6a1');
  add([x,h+.32,z],[.75,.15,.75],'#526680');
 };
 const flower=(x,z,c)=>{
  add([x,.23,z],[.09,.46,.09],'#458a59','box');
  add([x,.48,z],[.34,.23,.34],c,'round');
  add([x,.61,z],[.14,.08,.14],'#f6d874','round');
 };
 const tree=(x,z)=>{
  add([x,.85,z],[.46,1.7,.46],'#946344');
  add([x,2.15,z],[2.2,1.35,2.2],'#4b9d79');
  add([x,3,z],[1.55,.85,1.55],'#70bf8b');
  add([x,3.48,z],[.75,.35,.75],'#93d59b');
 };
 return {add,lamp,flower,tree};
}
