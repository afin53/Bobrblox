const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function driveStep(car,dt,input,place){
 const throttle=clamp(input.throttle,-1,1),steer=clamp(input.steer,-1,1);
 if(throttle)car.speed=clamp(car.speed+throttle*(car.speed*throttle<0?24:12)*dt,-7,22);
 else car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-4*dt);
 car.yaw+=steer*clamp(car.speed/7,-1,1)*1.65*dt;
 const p=[car.p[0]+Math.sin(car.yaw)*car.speed*dt,0,car.p[2]+Math.cos(car.yaw)*car.speed*dt];
 const limit=(place.ground?.size||100)/2-2.5;
 const hit=Math.abs(p[0])>limit||Math.abs(p[2])>limit||(place.parts||[]).some(b=>!b.decor&&!b.damage&&b.p[1]+b.s[1]/2>.2&&Math.abs(p[0]-b.p[0])<b.s[0]/2+1.1&&Math.abs(p[2]-b.p[2])<b.s[2]/2+1.1);
 if(hit)car.speed*=-.22;else car.p=p;
 const points=place.drive?.checkpoints||[];
 if(points.length&&Math.hypot(car.p[0]-points[car.checkpoint][0],car.p[2]-points[car.checkpoint][2])<5){
  car.checkpoint=(car.checkpoint+1)%points.length;if(!car.checkpoint)car.laps++;
 }
}
