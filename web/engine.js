export const palette = ['#f6c945','#ef6a64','#ff9854','#4dc8aa','#5b9df4','#9279e8','#f4f1df','#34435a','#53372d','#a66b43','#e9c88b','#e8dbea'];
export const defaults = {head:'#f6c945',torso:'#5b9df4',leftArm:'#f6c945',rightArm:'#f6c945',leftLeg:'#34435a',rightLeg:'#34435a',hair:'#53372d'};
export const accessoryNames={cap:'Кепочка',triangle:'Голова трикутник',crown:'Корона',headphones:'Навушники',halo:'Німб',backpack:'Рюкзак',wings:'Крила',scarf:'Шарф',visor:'Візор',antenna:'Антена',foxEars:'Лисячі вуха',horns:'Кристалічні роги',shades:'Окуляри',armor:'Наплічники',tail:'Лисячий хвіст',bot:'Робот-рюкзак',hairShort:'Коротке волосся',hairSpiky:'Їжачок',hairLong:'Довге волосся',hairCurly:'Кучері'};
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,n)=>a.map(v=>v*n), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/(Math.hypot(...a)||1));
const faces=[[[0,3,2,1],[0,0,-1]],[[4,5,6,7],[0,0,1]],[[0,4,7,3],[-1,0,0]],[[1,2,6,5],[1,0,0]],[[3,7,6,2],[0,1,0]],[[0,1,5,4],[0,-1,0]]];
const prismFaces=[[[0,2,1],[0,0,-1]],[[3,4,5],[0,0,1]],[[0,3,5,2],norm([-1,.5,0])],[[1,2,5,4],norm([1,.5,0])],[[0,1,4,3],[0,-1,0]]];
const meshCache=new Map();
function meshFor(sx,sy,sz,shape){
 const key=[sx,sy,sz,shape].join(':');if(meshCache.has(key))return meshCache.get(key);
 const half=[sx,sy,sz];let verts=[],polys=[];
 if(shape==='bevel'){
  const r=Math.min(...half)*.24,ids=new Map();
  const id=(signs,axis)=>ids.get(signs.join(',')+':'+axis);
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   const signs=[x,y,z];
   for(let axis=0;axis<3;axis++){
    ids.set(signs.join(',')+':'+axis,verts.length);
    verts.push(half.map((h,i)=>signs[i]*(h-(i===axis?0:r))));
   }
  }
  for(let a=0;a<3;a++)for(const sign of [-1,1]){
   const b=(a+1)%3,c=(a+2)%3,poly=[],n=[0,0,0];n[a]=sign;
   for(const [sb,sc] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    let v=[0,0,0];v[a]=sign;v[b]=sb;v[c]=sc;poly.push(id(v,a));
   }polys.push([poly,n]);
  }
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)for(const sa of [-1,1])for(const sb of [-1,1]){
   const c=3-a-b,v=[0,0,0],w=[0,0,0],n=[0,0,0];
   v[a]=w[a]=sa;v[b]=w[b]=sb;v[c]=-1;w[c]=1;n[a]=sa;n[b]=sb;
   polys.push([[id(v,a),id(w,a),id(w,b),id(v,b)],norm(n)]);
  }
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   const v=[x,y,z];polys.push([[id(v,0),id(v,1),id(v,2)],norm(v)]);
  }
 }else if(shape==='sphere'){
  const rings=8,count=12;
  for(let j=0;j<=rings;j++)for(let i=0;i<count;i++){
   const lat=-Math.PI/2+j*Math.PI/rings,a=i*2*Math.PI/count;
   verts.push([sx*Math.cos(lat)*Math.cos(a),sy*Math.sin(lat),sz*Math.cos(lat)*Math.sin(a)]);
  }
  for(let j=0;j<rings;j++)for(let i=0;i<count;i++){
   const a=j*count+i,b=j*count+(i+1)%count,c=b+count,d=a+count;
   const n=norm(verts[a].map((v,k)=>(v+verts[b][k]+verts[c][k]+verts[d][k])/4));
   polys.push([[a,b,c,d],n,(j===2||j===5)&&i%3===0?'#34435a':undefined]);
  }
 }else if(shape==='round'){
  const count=16;
  for(const y of [-sy,sy])for(let i=0;i<count;i++){
   let a=i*2*Math.PI/count;verts.push([sx*Math.cos(a),y,sz*Math.sin(a)]);
  }
  polys.push([Array.from({length:count},(_,i)=>i),[0,-1,0]],
   [Array.from({length:count},(_,i)=>i+count),[0,1,0]]);
  for(let i=0;i<count;i++){
   let j=(i+1)%count,a=(i+.5)*2*Math.PI/count;
   polys.push([[i,j,j+count,i+count],norm([Math.cos(a)/(sx||1),0,Math.sin(a)/(sz||1)])]);
  }
 }else{
  verts=shape==='prism'?[[-sx,-sy,-sz],[sx,-sy,-sz],[0,sy,-sz],[-sx,-sy,sz],[sx,-sy,sz],[0,sy,sz]]:
   [[-sx,-sy,-sz],[sx,-sy,-sz],[sx,sy,-sz],[-sx,sy,-sz],[-sx,-sy,sz],[sx,-sy,sz],[sx,sy,sz],[-sx,sy,sz]];
  polys=shape==='prism'?prismFaces:faces;
 }
 const mesh={verts,polys};meshCache.set(key,mesh);return mesh;
}
const light=norm([-.6,1,.7]);
function shade(hex,k){
 const n=parseInt(hex.slice(1),16); return 'rgb('+[n>>16,(n>>8)&255,n&255].map(c=>Math.min(255,Math.round(c*k))).join(',')+')';
}

// Software depth buffer for browsers where WebGL is unavailable.
class CanvasRenderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});this.cache=new Map();}
 draw(boxes,{eye,target,ortho=0,fov=55}){
  const c=this.canvas,ctx=this.ctx,w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio||1,1.5,1200/w,900/h),W=Math.max(1,Math.round(w*ratio)),H=Math.max(1,Math.round(h*ratio));
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;this.image=null;}
  if(!this.image||this.image.width!==W||this.image.height!==H){this.image=ctx.createImageData(W,H);this.pixels=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(W*H);}
  const pix=this.pixels,depth=this.depth;pix.fill(0);depth.fill(0);
  const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f),focal=H/(2*Math.tan(fov*Math.PI/360)),scale=ortho?ortho*ratio:0;
  const project=p=>{let v=sub(p,eye),z=dot(v,f),k=scale||focal/z;return [W/2+dot(v,right)*k,H/2-dot(v,up)*k,z];};
  function tri(a,b,c,color){
   let x0=a[0],y0=a[1],x1=b[0],y1=b[1],x2=c[0],y2=c[1];
   let det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(det)<.00001)return;
   let minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(W-1,Math.ceil(Math.max(x0,x1,x2)));
   let minY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),maxY=Math.min(H-1,Math.ceil(Math.max(y0,y1,y2)));
   let inv=1/det,ax=(y1-y2)*inv,ay=(x2-x1)*inv,bx=(y2-y0)*inv,by=(x0-x2)*inv;
   let za=1/a[2],zb=1/b[2],zc=1/c[2];
   for(let y=minY;y<=maxY;y++){
    let u=ax*(minX+.5-x2)+ay*(y+.5-y2),v=bx*(minX+.5-x2)+by*(y+.5-y2),idx=y*W+minX;
    for(let x=minX;x<=maxX;x++,idx++,u+=ax,v+=bx){
     let t=1-u-v;if(u<-.00001||v<-.00001||t<-.00001)continue;
     let z=u*za+v*zb+t*zc;if(z>depth[idx]){depth[idx]=z;pix[idx]=color;}
    }
   }
  }
  for(const b of boxes){
   const [x,y,z]=b.p,[sx,sy,sz]=b.s.map(v=>v/2),a=b.rx||0,co=Math.cos(a),si=Math.sin(a),ry=b.ry||0,cy=Math.cos(ry),ss=Math.sin(ry);
   const rot=v=>{let yy=v[1]*co-v[2]*si,zz=v[1]*si+v[2]*co;return [v[0]*cy+zz*ss,yy,-v[0]*ss+zz*cy];};
   const mesh=b.mesh||meshFor(sx,sy,sz,b.shape),verts=mesh.verts.map(v=>add([x,y,z],rot(v)));
   const pv=verts.map(project);
   let rgb=this.cache.get(b.c);if(!rgb){let n=parseInt(b.c.slice(1),16);rgb=[n>>16,(n>>8)&255,n&255];this.cache.set(b.c,rgb);}
   for(const [ids,n0,faceColor] of mesh.polys){
    if(faceColor){let n=parseInt(faceColor.slice(1),16);rgb=[n>>16,(n>>8)&255,n&255];}
    let n=rot(n0),center=mul(ids.map(i=>verts[i]).reduce(add,[0,0,0]),1/ids.length);
    if(dot(n,sub(eye,center))<=0||ids.some(i=>pv[i][2]<.15))continue;
    let k=.62+.38*Math.max(0,dot(n,light)),r=Math.round(rgb[0]*k),g=Math.round(rgb[1]*k),bl=Math.round(rgb[2]*k),color=(255<<24)|(bl<<16)|(g<<8)|r;
    for(let j=1;j<ids.length-1;j++)tri(pv[ids[0]],pv[ids[j]],pv[ids[j+1]],color);
   }
  }
  ctx.putImageData(this.image,0,0);
 }
}
export const box=(p,s,c,extra={})=>({p,s,c,...extra});
export function avatar(pos,colors=defaults,phase=0,amount=0,accessories={},sit=0){
 let [x,y,z]=pos, swing=Math.sin(phase)*.66*amount;
 const part=(dx,dy,dz,s,c,rx=0,shape)=>box([x+dx,y+dy,z+dz],s,c,{rx,shape});
 const limb=(dx,hip,length,c,angle,width,depth)=>part(dx,hip-Math.cos(angle)*length/2,-Math.sin(angle)*length/2,[width,length,depth],c,angle,'bevel');
 const triangle=!!accessories.triangle;
 const parts=[
 triangle?part(0,2.7,0,[1.24,1.16,.82],colors.head,0,'prism'):part(0,2.65,0,[.84,.78,.78],colors.head,0,'bevel'),
 part(0,1.83,0,[1.02,.94,.52],colors.torso,0,'bevel'),
 limb(-.77,2.30,.94,colors.leftArm,swing,.46,.5),
 limb(.77,2.30,.94,colors.rightArm,-swing,.46,.5),
 limb(-.26,1.43,1.42,colors.leftLeg,-swing,.49,.52),
 limb(.26,1.43,1.42,colors.rightLeg,swing,.49,.52),
 part(-.13,2.73,triangle ? .417 : .397,[.075,.11,.025],'#263044'),
 part(.13,2.73,triangle ? .417 : .397,[.075,.11,.025],'#263044'),
 part(0,2.52,triangle ? .418 : .398,[.2,.045,.025],'#263044'),
 part(-.23,1.99,.269,[.19,.045,.025],'#d5e7f8'),
 part(-.23,1.86,.269,[.19,.045,.025],'#d5e7f8'),
 part(-.305,1.925,.269,[.045,.12,.025],'#d5e7f8'),
 part(-.155,1.925,.269,[.045,.12,.025],'#d5e7f8')
 ];
 if(accessories.cap){
  let top=triangle?3.21:3.04;
  parts.push(part(0,top+.14,0,[.96,.28,.92],'#ef6a64',0,'round'),
   part(0,top+.30,0,[.72,.13,.70],'#ff9854',0,'round'),
   part(0,top+.38,0,[.17,.07,.17],'#f6c945',0,'round'),
   part(0,top+.025,.48,[.83,.09,.58],'#ef6a64',0,'round'));
 }
 const metal='#d7e5f3',gold='#f6c945',dark='#34435a',violet='#9279e8';
 if(accessories.crown){
  parts.push(part(0,3.12,0,[.94,.18,.88],gold,0,'round'));
  for(let i=0;i<5;i++){let a=i*2*Math.PI/5;parts.push(part(Math.sin(a)*.34,3.32,Math.cos(a)*.34,[.18,.3,.18],gold,0,'prism'));}
 }
 if(accessories.headphones){
  parts.push(part(0,3.07,0,[.9,.12,.15],dark,0,'bevel'));
  for(const x of [-.49,.49])parts.push(part(x,2.67,0,[.18,.45,.38],violet,0,'bevel'),part(x*1.12,2.67,0,[.06,.24,.23],metal,0,'round'));
 }
 if(accessories.halo)for(let i=0;i<16;i++){let a=i*2*Math.PI/16;parts.push(part(Math.sin(a)*.5,3.53,Math.cos(a)*.5,[.19,.09,.19],gold,0,'round'));}
 if(accessories.backpack)parts.push(part(0,1.83,-.48,[.82,.92,.43],violet,0,'bevel'),part(0,1.61,-.72,[.62,.37,.2],'#5b9df4',0,'bevel'),part(0,2.27,-.52,[.4,.12,.25],metal,0,'bevel'));
 if(accessories.wings)for(const x of [-1,1]){
  parts.push(part(x*.62,2.02,-.48,[.5,.77,.16],metal,-.3,'bevel'),
   part(x*.95,2.18,-.52,[.32,.61,.14],'#a9c9ef',-.3,'bevel'),
   part(x*1.19,2.34,-.55,[.23,.44,.12],metal,-.3,'bevel'));
 }
 if(accessories.scarf)parts.push(part(0,2.31,0,[1.02,.18,.66],'#ef6a64',0,'round'),part(.27,2.02,-.4,[.22,.52,.11],'#ff9854',-.25,'bevel'));
 if(accessories.visor)parts.push(part(0,2.77,.43,[.82,.24,.12],'#4dc8aa',0,'bevel'),part(0,2.82,.5,[.61,.045,.035],metal));
 if(accessories.antenna)parts.push(part(.38,3.19,0,[.08,.42,.08],metal,0,'round'),part(.38,3.44,0,[.2,.2,.2],'#4dc8aa',0,'sphere'));
 if(accessories.foxEars)for(const d of [-1,1]){
  parts.push(part(d*.31,3.26,0,[.34,.53,.32],'#e99558',0,'prism'),
   part(d*.31,3.25,.165,[.18,.31,.035],'#f4c6b5',0,'prism'));
 }
 if(accessories.horns)for(const d of [-1,1]){
  parts.push(part(d*.33,3.15,0,[.28,.2,.28],dark,0,'round'),
   part(d*.33,3.39,0,[.22,.42,.22],violet,0,'prism'),
   part(d*.33,3.59,0,[.12,.19,.12],'#c8b8ff',0,'prism'));
 }
 if(accessories.shades){
  for(const d of [-1,1])parts.push(part(d*.23,2.75,.43,[.35,.25,.09],dark,0,'bevel'),
   part(d*.23,2.79,.482,[.22,.13,.025],'#4d8caa',0,'bevel'),
   part(d*.23-.06,2.82,.5,[.09,.027,.02],'#a2e6ed'));
  parts.push(part(0,2.78,.45,[.14,.06,.07],gold));
 }
 if(accessories.armor)for(const d of [-1,1]){
  parts.push(part(d*.77,2.31,0,[.57,.26,.66],dark,0,'bevel'),
   part(d*.77,2.45,0,[.46,.13,.53],metal,0,'bevel'),
   part(d*.77,2.52,0,[.16,.06,.38],'#4dc8aa'));
 }
 if(accessories.tail){
  parts.push(part(0,1.49,-.56,[.31,.35,.45],'#e99558',0,'bevel'),
   part(0,1.34,-.89,[.43,.44,.5],'#e99558',-.35,'bevel'),
   part(0,1.35,-1.17,[.36,.4,.37],'#f4dfbd',-.35,'bevel'));
 }
 if(accessories.bot){
  parts.push(part(0,1.86,-.52,[.72,.76,.38],dark,0,'bevel'),
   part(0,1.95,-.74,[.57,.43,.18],metal,0,'bevel'));
  for(const d of [-1,1])parts.push(part(d*.15,1.99,-.84,[.12,.14,.07],'#4dc8aa',0,'round'));
  parts.push(part(0,1.61,-.74,[.38,.12,.17],violet,0,'bevel'));
 }
 const hair=colors.hair||'#53372d',ht=triangle?3.23:3.03;
 if(accessories.hairShort||accessories.hairSpiky||accessories.hairLong||accessories.hairCurly){
  parts.push(part(0,ht,0,[.88,.24,.82],hair,0,'bevel'),
   part(0,ht-.18,-.35,[.83,.37,.2],hair,0,'bevel'));
  for(const d of [-1,1])parts.push(part(d*.4,ht-.17,0,[.13,.33,.62],hair,0,'bevel'));
  if(accessories.hairSpiky)for(let i=0;i<5;i++)parts.push(part((i-2)*.17,ht+.22,(i%2)*.18,[.19,.43,.22],hair,0,'prism'));
  if(accessories.hairLong)for(const d of [-1,1])parts.push(part(d*.33,ht-.51,-.36,[.25,.68,.24],hair,0,'bevel'));
  if(accessories.hairCurly)for(let i=0;i<6;i++)parts.push(part((i%3-1)*.27,ht+.13,Math.floor(i/3)*.34-.17,[.32,.3,.32],hair,0,'bevel'));
  if(accessories.hairShort)for(let i=0;i<3;i++)parts.push(part((i-1)*.26,ht-.1,.39,[.27,.18,.15],hair,0,'bevel'));
 }
 if(sit>0){
  const t=Math.max(0,Math.min(1,sit)),drop=.58*t;
  const legs=parts.splice(4,2);
  for(const b of parts)b.p[1]-=drop;
  for(const [i,dx,c] of [[0,-.26,colors.leftLeg],[1,.26,colors.rightLeg]]){
   const upper=(i?swing:-swing)-Math.PI*.5*t,lower=upper+Math.PI*.5*t;
   const segment=(hy,hz,angle)=>box([x+dx,y+hy-Math.cos(angle)*.355,z+hz-Math.sin(angle)*.355],[.49,.71,.52],c,{rx:angle,shape:'bevel'});
   parts.push(segment(1.43-drop,0,upper));
   parts.push(segment(1.43-drop-Math.cos(upper)*.71,-Math.sin(upper)*.71,lower));
  }
 }
 return parts;
}
export function stud(p,c,size=.3){return box(p,[size,.12,size],c,{shape:'round'});}

export function turn(parts,origin,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);return parts.map(b=>{let x=b.p[0]-origin[0],z=b.p[2]-origin[2];return {...b,p:[origin[0]+x*c+z*s,b.p[1],origin[2]-x*s+z*c],ry:yaw};});}

// Depth-tested WebGL renderer. The 2D renderer remains available on devices without WebGL.
class GLRenderer {
 constructor(canvas,gl){
  this.canvas=canvas;this.gl=gl;
  const shader=(type,src)=>{let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
  let prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
   attribute vec3 aPos; attribute vec3 aColor;
   uniform vec3 uEye,uForward,uRight,uUp;
   uniform vec2 uScale; uniform float uOrtho;
   varying vec3 vColor;
   void main(){
    vec3 v=aPos-uEye;
    float z=dot(v,uForward);
    vec2 xy=vec2(dot(v,uRight),dot(v,uUp))*uScale;
    if(uOrtho>0.5) gl_Position=vec4(xy,z/200.0-1.0,1.0);
    else gl_Position=vec4(xy,z*1.0002-0.3,z);
    vColor=aColor;
   }`));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
   precision mediump float; varying vec3 vColor;
   void main(){gl_FragColor=vec4(vColor,1.0);}`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  this.prog=prog;this.buf=gl.createBuffer();this.pos=gl.getAttribLocation(prog,'aPos');this.col=gl.getAttribLocation(prog,'aColor');
  this.u=Object.fromEntries(['uEye','uForward','uRight','uUp','uScale','uOrtho'].map(k=>[k,gl.getUniformLocation(prog,k)]));
  this.cache=new Map();
 }
 draw(boxes,{eye,target,ortho=0,fov=55}){
  const gl=this.gl,c=this.canvas,r=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r);}
  gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.useProgram(this.prog);
  const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f),focal=h/(2*Math.tan(fov*Math.PI/360));
  gl.uniform3fv(this.u.uEye,eye);gl.uniform3fv(this.u.uForward,f);gl.uniform3fv(this.u.uRight,right);gl.uniform3fv(this.u.uUp,up);
  gl.uniform2f(this.u.uScale,2*(ortho||focal)/w,2*(ortho||focal)/h);gl.uniform1f(this.u.uOrtho,ortho?1:0);
  const data=[];
  for(const b of boxes){
   const [x,y,z]=b.p,[sx,sy,sz]=b.s.map(v=>v/2),a=b.rx||0,co=Math.cos(a),si=Math.sin(a),ry=b.ry||0,cy=Math.cos(ry),ss=Math.sin(ry);
   const rot=v=>{let yy=v[1]*co-v[2]*si,zz=v[1]*si+v[2]*co;return [v[0]*cy+zz*ss,yy,-v[0]*ss+zz*cy];};
   const mesh=b.mesh||meshFor(sx,sy,sz,b.shape),verts=mesh.verts.map(v=>add([x,y,z],rot(v)));
   let rgb=this.cache.get(b.c);if(!rgb){let n=parseInt(b.c.slice(1),16);rgb=[n>>16,(n>>8)&255,n&255].map(v=>v/255);this.cache.set(b.c,rgb);}
   for(const [ids,n0,faceColor] of mesh.polys){
    let n=rot(n0),center=mul(ids.map(i=>verts[i]).reduce(add,[0,0,0]),1/ids.length);
    if(dot(n,sub(eye,center))<=0)continue;
    let faceRgb=rgb;
    if(faceColor){faceRgb=this.cache.get(faceColor);if(!faceRgb){let n=parseInt(faceColor.slice(1),16);faceRgb=[n>>16,(n>>8)&255,n&255].map(v=>v/255);this.cache.set(faceColor,faceRgb);}}
    let k=.62+.38*Math.max(0,dot(n,light)),color=faceRgb.map(v=>Math.min(1,v*k));
    for(let j=1;j<ids.length-1;j++)for(const k of [0,j,j+1])data.push(...verts[ids[k]],...color);
   }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(this.pos);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(this.col);gl.vertexAttribPointer(this.col,3,gl.FLOAT,false,24,12);
  gl.drawArrays(gl.TRIANGLES,0,data.length/6);
 }
}
export class Renderer {
 constructor(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  this.impl=gl?new GLRenderer(canvas,gl):new CanvasRenderer(canvas);
 }
 draw(boxes,view){this.impl.draw(boxes,view);}
 dispose(){const gl=this.impl.gl;if(gl){gl.deleteBuffer(this.impl.buf);gl.deleteProgram(this.impl.prog);gl.getExtension("WEBGL_lose_context")?.loseContext();}}
}
export function projectPoint(p,{eye,target,fov=58},width,height){
 const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f),v=sub(p,eye),z=dot(v,f);
 if(z<.15)return null;
 const k=height/(2*Math.tan(fov*Math.PI/360)*z);
 return [width/2+dot(v,right)*k,height/2-dot(v,up)*k,z];
}
