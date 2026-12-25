import { MAP, roadX, surfaceAt } from './terrain.js';
import { contact } from './world.js';

export function wheelPoint(car,lx,lz){const c=Math.cos(car.angle),s=Math.sin(car.angle);return{x:car.x+lx*c+lz*s,z:car.z-lx*s+lz*c}}
export function wheelHeight(car,lx,lz){const p=wheelPoint(car,lx,lz);return surfaceAt(p.x,p.z).height}

const axles=[[-9,17],[9,17],[-9,-17],[9,-17]];
function ground(car){
  car.wheels ??= (car.quad?axles.map(([x,z])=>[Math.sign(x)*5.1,Math.sign(z)*7.35]):axles).map(([x,z])=>({x,z,spin:0,turn:0}));
  for(const w of car.wheels)w.height=wheelHeight(car,w.x,w.z);
  const [fl,fr,rl,rr]=car.wheels.map(w=>w.height);
  car.pitch=(fl+fr-rl-rr)/(4*car.wheels[0].z);
  car.roll=(fr+rr-fl-rl)/(4*car.wheels[1].x);
  car.height=(fl+fr+rl+rr)/4;
  car.body ??= {pitch:car.pitch,roll:car.roll,lift:0,vpitch:0,vroll:0,vlift:0};
}
function suspension(car,h,travel,rotation,steer,accel,oldHeight){
  const b=car.body;
  const limit=(v,max)=>Math.max(-max,Math.min(max,v));
  function spring(key,target,base,max){
    const rate='v'+key;
    b[rate]+=h*(285*(target-b[key])-23*b[rate]);
    b[key]=base+limit(b[key]+h*b[rate]-base,max);
  }
  spring('pitch',car.pitch+limit(accel*.00032,.047),car.pitch,.061);
  spring('roll',car.roll+limit(rotation/(h||1)*car.speed*.00049,.075),car.roll,.085);
  const rise=car.height-oldHeight;
  b.lift+=limit((b.rise??rise)-rise,.24);
  b.rise=rise;
  spring('lift',0,0,.55);
  for(const w of car.wheels){
    // The inner wheel travels a shorter arc and steers more sharply.
    const path=travel-w.x*rotation;
    if(!(car.locked&&w.z<0))w.spin=(w.spin+Math.sign(path)*Math.hypot(path,w.z*rotation)/4.35)%(Math.PI*2);
    const radius=Math.max(car.quad?24:51,Math.abs(car.speed)*1.15/(car.quad?2.28:1.84));
    const target=w.z>0?steer*Math.atan((car.quad?14.7:34)/(radius-steer*w.x)):0;
    w.turn+=(target-w.turn)*(1-Math.exp(-18*h));
  }
}
export function advanceVehicle(car,input,dt){
  ground(car);
  let obstacle=null;
  const count=Math.max(1,Math.ceil(dt*120)),h=dt/count;
  for(let i=0;i<count;i++){
    const grass=surfaceAt(car.x,car.z).type==='grass';
    const v=car.speed,oldX=car.x,oldZ=car.z,oldAngle=car.angle,oldHeight=car.height;
    const gravity=135*car.pitch/Math.hypot(1,car.pitch);
    const throttle=input.gas?(v<0?155:(car.quad?128:108)):input.brake?(v>0?-166:-80):0;
    const drag=(grass?.96:.81)*v+Math.sign(v)*Math.min(grass?10:7,Math.abs(v)*4);
    car.speed=Math.max(-41,Math.min(car.quad?124:108,v+h*(throttle*(grass?.9:1)-gravity-drag)));
    // Parking fixes the chassis. The handbrake locks only the rear axle.
    car.locked=!!input.handbrake;
    car.slide??=0;
    if(car.locked){
      const decel=(grass?43:58)+Math.max(-26,Math.min(26,Math.sign(v)*gravity));
      car.speed=Math.sign(v)*Math.max(0,Math.abs(v)-decel*h);
    }
    if(input.hold){car.speed=car.slide=0;car.locked=false}
    if(!throttle&&Math.abs(car.speed)<1&&Math.abs(gravity)<11)car.speed=0;
    const steer=Number(!!input.left)-Number(!!input.right);
    const yaw=steer*Math.sign(car.speed)*Math.min(1,Math.abs(car.speed)/32)*(car.quad?2.28:1.84);
    const turn=yaw*h*(car.locked?1.36:1);
    // Rotate momentum into the new wheel frame. Grip returns progressively.
    if(car.locked||Math.abs(car.slide)>.02){
      const lateral=car.slide,forward=car.speed;
      car.speed=forward*Math.cos(turn)+lateral*Math.sin(turn);
      car.slide=lateral*Math.cos(turn)-forward*Math.sin(turn);
      const grip=car.locked?(grass?1.1:1.55):(grass?5.8:8.4);
      car.slide*=Math.exp(-grip*h);
      if(Math.abs(car.slide)<.03||Math.hypot(car.speed,car.slide)<1)car.slide=0;
    }
    const angle=car.angle+turn;
    const distance=h*car.speed*1.15/Math.hypot(1,car.pitch);
    let x=car.x+Math.sin(angle)*distance,z=car.z+Math.cos(angle)*distance;
    x+=Math.cos(angle)*car.slide*h*1.15;
    z-=Math.sin(angle)*car.slide*h*1.15;
    // Slide along glancing contacts, including the rotation of the corners.
    for(let j=0;j<4;j++){
      const hit=contact(x,z,angle,car);
      if(!hit)break;
      obstacle=hit.kind;
      x+=hit.nx*(hit.overlap+.001);z+=hit.nz*(hit.overlap+.001);
      car.slide=0;
      const impact=Math.abs(hit.nx*Math.sin(angle)+hit.nz*Math.cos(angle));
      if(impact>.82)car.speed=0;
      else car.speed*=Math.exp(-h*impact*5);
    }
    const type=surfaceAt(x,z).type;
    if(Math.abs(x)>MAP.maxX-30||Math.abs(z)>MAP.maxZ-30||type==='river'||type==='void'||contact(x,z,angle,car)){
      car.speed=car.slide=0;obstacle='LÍMITE';
    }else Object.assign(car,{x,z,angle});
    ground(car);
    const travel=((car.x-oldX)*Math.sin(angle)+(car.z-oldZ)*Math.cos(angle))*Math.hypot(1,car.pitch);
    suspension(car,h,travel,car.angle-oldAngle,steer,h?(car.speed-v)/h:0,oldHeight);
  }
  return {surface:surfaceAt(car.x,car.z).type,slope:car.pitch,obstacle};
}
