import {box,stud,avatar,defaults,Renderer} from './engine.js';
import {carModel} from './car-model.js';
const B=box;
function tiles(arr,x,z,n,m,y,c,step=1){
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)arr.push(stud([x+i*step,y,z+j*step],c,.38));
}
function tree(a,x,y,z){
 const bevel=(p,s,c)=>B(p,s,c,{shape:'bevel'});
 a.push(bevel([x,y+.66,z],[.4,1.32,.4],'#a26c45'),
  bevel([x+.32,y+1.1,z],[.75,.22,.27],'#b77d4c'),
  bevel([x,y+1.7,z],[1.65,1.15,1.65],'#36a86d'),
  bevel([x-.15,y+2.38,z],[1.28,.55,1.28],'#65cd84'),
  bevel([x+.02,y+2.7,z],[.8,.27,.8],'#8be49b'),stud([x,y+2.88,z],'#a3edac',.32));
}
function island(){
 let a=[B([0,-.65,0],[9,1.05,7],'#475f82'),B([0,-1.25,0],[7.7,.35,5.9],'#344767'),B([0,-1.56,0],[5.6,.28,4.2],'#293b58'),B([0,-.02,0],[9.12,.34,7.12],'#55bb83')];
 tiles(a,-4,-3,9,7,.19,'#72d596');return a;
}
export function scene(kind){
 if(kind==='skyline'){
  const a=[B([0,-.65,0],[10,.7,7],'#455579')],cs=['#58c7b4','#6c9ded','#a18ae8','#e99964'];
  for(let i=0;i<7;i++){
   const x=-4+i*1.32,y=i*.31,z=Math.sin(i*1.5)*1.5;
   a.push(B([x,y,z],[1.15,.48,1.25],cs[i%4],{shape:'bevel'}),
    B([x,y-.33,z],[.85,.18,.9],'#34435a'),B([x,y+.26,z],[.34,.04,.34],'#f6df82',{shape:'round'}));
  }
  return a;
 }
 if(kind==='crystals'){
  const a=[B([0,-.5,0],[10,.9,7],'#486d70'),B([0,-.02,0],[9.8,.18,6.8],'#78ae94')];
  for(let i=0;i<12;i++){
   const x=-4+(i%6)*1.6,z=i<6?-1.7:1.2,h=.65+(i%3)*.4,c=i%2?'#b89bff':'#65e4c7';
   a.push(B([x,.1+h/2,z],[.7,h,.7],c,{shape:'prism'}),B([x,.11,z],[.95,.12,.95],'#567d86',{shape:'round'}));
  }
  return a;
 }
 if(kind==='pulse'){
  const a=[B([0,-.5,0],[10,.9,7],'#455579'),B([0,0,0],[9.7,.15,6.7],'#7186bb')];
  for(const x of [-4.7,4.7])a.push(B([x,.65,0],[.27,1.3,6.6],'#5368a0'));
  a.push(B([0,.65,-3.2],[9.6,1.3,.25],'#5368a0'));
  for(const x of [-2.7,0,2.7])a.push(B([x,.5,-1.3],[1,1,1],'#747bc3',{shape:'bevel'}),
   B([x,1.35,-1.3],[.65,.65,.65],'#65e4c7',{shape:'sphere'}));
  a.push(...avatar([0,.08,2],{...defaults,torso:'#9279e8'},0,0,{visor:true}));
  return a;
 }
 if(kind==='football'){
  const a=[B([0,-.5,0],[10,.9,7],'#476c55'),B([0,0,0],[9.8,.15,6.8],'#60a56c'),B([0,.09,0],[9,.02,.10],'#e8efda')];
  for(const x of [-3,3])a.push(B([x,1,-2],[.14,2,.14],'#eef3ef'));
  a.push(B([0,2,-2],[6.2,.15,.15],'#eef3ef'),B([0,.5,0],[.85,.85,.85],'#f3f1e4',{shape:'sphere'}));
  return a;
 }
 if(kind==='drive'){
  const a=[B([0,-.5,0],[10,.9,7],'#637c67'),B([0,-.01,0],[9.8,.12,6.8],'#465364'),carModel([0,.06,0],-.65)];
  for(let x=-4;x<=4;x+=2)a.push(B([x,.07,-2.6],[.9,.04,.12],'#f2c550'));
  return a;
 }
 if(kind==='hero'||kind==='lab'){
 let a=island();tree(a,-3,.2,-2);tree(a,-3,.2,.2);
 a.push(B([1,.28,0],[3.3,.18,2.5],'#f3c761'));
 // A block-built portal
 a.push(B([.0,1.55,-.75],[.48,2.55,.58],'#7289ee'),B([2.25,1.55,-.75],[.48,2.55,.58],'#7289ee'),B([1.13,2.78,-.75],[2.75,.52,.58],'#9a86f1'),B([1.13,1.53,-.8],[1.75,2,.09],'#53d9e6'));
 for(let i=0;i<4;i++)a.push(stud([.1+i*.68,3.09,-.75],'#b6a6ff',.32));
 for(const x of [0,2.25])for(let y=.65;y<2.6;y+=.55)
  a.push(B([x,y,-.43],[.26,.12,.09],'#a4b2ff'));
 a.push(B([1.13,1.53,-.733],[.09,1.6,.035],'#9bf3ec'));
 a.push(...avatar([2.8,.27,1.65],{...defaults,torso:'#ef7568'}));
 a.push(B([-1.4,.57,1.4],[1,.65,1],'#e8ad46'),stud([-1.4,.95,1.4],'#ffd86c',.45));
 return a;
 }
 if(kind==='network'){
 let a=[B([0,-.5,0],[9,.9,7],'#475f82'),B([0,0,0],[9,.2,7],'#91a8bd')];
 tiles(a,-4,-3,9,7,.14,'#a4b8cd');
 a.push(B([0,1.2,0],[1.7,1.7,1.7],'#ffb34d'),B([-3,.6,-1],[2,1.2,2],'#5379bc'),B([3,.6,-1],[2,1.2,2],'#53ad9f'));
 a.push(...avatar([2,.2,2]));return a;
 }
 if(kind==='obby'){
 let a=[B([0,-1.1,0],[10,.4,7],'#33486b')];
 let colors=['#f16c73','#f5ad50','#f1d25d','#56c697','#5caaf1','#a58af0'];
 for(let i=0;i<6;i++){let x=-4+i*1.55,y=-.4+i*.45,z=Math.sin(i*1.8)*1.1;a.push(B([x,y,z],[1.15,.48,1.45],colors[i]),stud([x,y+.3,z],colors[i],.4));}
 a.push(...avatar([-.9,1.25,.6]));return a;
 }
 let a=island();for(const [x,z] of [[-3,-2],[-1,-2],[1,-2],[3,-2],[-3,1],[2,1]])tree(a,x,.25,z);
 a.push(...avatar([0,.25,1.2]));return a;
}
export function paint(canvas,kind,colors,accessories={}){
 const r=new Renderer(canvas);
 const render=()=>{
  if(kind==='avatar')r.draw(avatar([0,0,0],colors||defaults,0,0,accessories),{eye:[5,3.8,8],target:[0,1.65,0],ortho:Math.min(canvas.clientWidth/4.3,canvas.clientHeight/4.1)});
  else r.draw(scene(kind),{eye:[15,13,19],target:[0,.6,0],ortho:Math.min(canvas.clientWidth/13.4,canvas.clientHeight/8.1)});
 };
 render();const ob=new ResizeObserver(render);ob.observe(canvas);return ()=>{ob.disconnect();r.dispose();};
}
