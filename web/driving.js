const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const forward=y=>[Math.sin(y),Math.cos(y)],right=y=>[Math.cos(y),-Math.sin(y)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function axes(y){return [right(y),forward(y)];}
function radius(axis,basis,half){return Math.abs(dot(axis,basis[0]))*half[0]+Math.abs(dot(axis,basis[1]))*half[1];}
// Separating-axis test for oriented rectangles in the XZ plane.
export function overlapRect(a,ah,b,bh){
 const aa=axes(a.yaw||0),ba=axes(b.yaw||0),d=[a.p[0]-b.p[0],a.p[2]-b.p[2]];
 let depth=Infinity,normal=null;
 for(const axis of [...aa,...ba]){
  const t=dot(d,axis),over=radius(axis,aa,ah)+radius(axis,ba,bh)-Math.abs(t);
  if(over<=0)return null;
  if(over<depth){depth=over;normal=axis.map(v=>v*(t<0?-1:1));}
 }
 return {depth,normal};
}
export function velocity(car){
 const f=forward(car.yaw),r=right(car.yaw),s=car.speed||0,l=car.side||0;
 return [f[0]*s+r[0]*l,f[1]*s+r[1]*l];
}
export function applyImpulse(car,impulse){
 const v=velocity(car).map((n,i)=>n+clamp(impulse[i],-15,15));
 car.speed=clamp(dot(v,forward(car.yaw)),-12,25);car.side=clamp(dot(v,right(car.yaw)),-12,12);
}
export function driveStep(car,dt,input,place,others=[],onImpact=()=>{}){
 const throttle=clamp(input.throttle,-1,1),steer=clamp(input.steer,-1,1);
 if(throttle)car.speed=clamp(car.speed+throttle*(car.speed*throttle<0?24:12)*dt,-7,22);
 else car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-4*dt);
 car.side=(car.side||0)*Math.exp(-3*dt);
 car.yaw-=steer*clamp(car.speed/7,-1,1)*1.65*dt;
 const v=velocity(car),p=[car.p[0]+v[0]*dt,0,car.p[2]+v[1]*dt],candidate={p,yaw:car.yaw};
 const limit=(place.ground?.size||100)/2-2.5;
 const hit=Math.abs(p[0])>limit||Math.abs(p[2])>limit||(place.parts||[]).some(b=>{
  if(b.decor||b.damage||b.p[1]-b.s[1]/2>=1.85||b.p[1]+b.s[1]/2<=.12)return false;
  return overlapRect(candidate,[1.1,2.25],{p:b.p,yaw:0},[b.s[0]/2,b.s[2]/2]);
 });
 if(hit){car.speed*=-.22;car.side=0;}else car.p=p;
 car.contacts ||= new Map();
 for(const other of others){
  if(!other?.p||!Number.isFinite(other.yaw))continue;
  const contact=overlapRect(car,[1.1,2.25],other,[1.1,2.25]);if(!contact){car.contacts.delete(other.sid);continue;}
  const n=contact.normal;
  car.p[0]+=n[0]*(contact.depth*.5+.01);car.p[2]+=n[1]*(contact.depth*.5+.01);
  const av=velocity(car),bv=velocity(other),relative=dot([av[0]-bv[0],av[1]-bv[1]],n);
  if(relative<-.2&&!car.contacts.has(other.sid)){
   const j=Math.min(12,-1.25*relative/2),imp=n.map(x=>x*j);
   applyImpulse(car,imp);onImpact(other.sid,imp.map(x=>-x));car.contacts.set(other.sid,true);
  }
 }
 const points=place.drive?.checkpoints||[];
 if(points.length&&Math.hypot(car.p[0]-points[car.checkpoint][0],car.p[2]-points[car.checkpoint][2])<5){
  car.checkpoint=(car.checkpoint+1)%points.length;if(!car.checkpoint)car.laps++;
 }
}
