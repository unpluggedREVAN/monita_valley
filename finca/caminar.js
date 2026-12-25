// Distances are in the same units as the truck and the baked height field.
export function onFoot(car,solids,MAP,U,surfaceAt,wheelPoint,vehicles=[car]){
 const m={};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const height=(x,z)=>surfaceAt(x,z).height;
 const box=v=>({x:v.x,z:v.z,c:Math.cos(v.angle),s:Math.sin(v.angle),w:v.w??11,l:v.l??29.5});
 function gap(o,x,z){
  const a=x-o.x,b=z-o.z;
  return Math.hypot(Math.max(0,Math.abs(a*o.c-b*o.s)-o.w),Math.max(0,Math.abs(a*o.s+b*o.c)-o.l));
 }
 function clear(x,z,skipFence=false,skipCar=false){
  if(Math.abs(x)>MAP.maxX-3||Math.abs(z)>MAP.maxZ-3||surfaceAt(x,z).type==='void')return false;
  if(vehicles.some(v=>v!==skipCar&&gap(box(v),x,z)<3.4))return false;
  return !solids.some(o=>!(skipFence&&o.kind==='CERCA')&&Math.abs(o.x-x)<o.w+o.l+4&&Math.abs(o.z-z)<o.w+o.l+4&&gap(o,x,z)<3.4);
 }
 function passage(a,b,skipFence=false,skipCar=false){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/2);
  for(let i=1;i<=n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,skipFence,skipCar))return false;
  return true;
 }
 function exit(car=vehicles[0],canExit=()=>true){
  if(Math.hypot(car.speed,car.slide||0)>3)return false;
  for(const [x,z] of car.quad?[[14,1],[-14,1],[12,-5],[-12,-5],[0,19],[0,-19]]:[[21,7],[-21,7],[17,6],[-17,6],[18,-9],[-18,-9],[0,37],[0,-37]]){
   const p=wheelPoint(car,x,z);
   if(!clear(p.x,p.z)||!passage(car,p,false,car)||!canExit(p))continue;
   car.speed=car.slide=0;
   Object.assign(m,p,{height:height(p.x,p.z),angle:.12,phase:0,stride:0,time:0,jump:null,air:0,land:0,driving:false});
   return true;
  }
  return false;
 }
 function near(){
  if(m.driving||m.jump)return null;
  let result=null,best=1.6*U;
  for(const v of vehicles){
   const distance=gap(box(v),m.x,m.z);
   if(distance<=best&&passage(m,v,false,v)){result=v;best=distance}
  }
  return result;
 }
 function vault(){
  let best=null,min=1.35*U;
  for(const o of solids){
   if(o.kind!=='CERCA')continue;
   const dx=m.x-o.x,dz=m.z-o.z,a=dx*o.c-dz*o.s,b=dx*o.s+dz*o.c;
   if(Math.abs(b)>o.l+2||Math.abs(a)>min||Math.abs(a)<.1)continue;
   const l=Math.abs(a)+.91*U,dir=-Math.sign(a);
   const x=m.x+o.c*dir*l,z=m.z-o.s*dir*l;
   if(!clear(x,z)||!passage(m,{x,z},true))continue;
   // Allow contiguous wire segments, never a second parallel fence.
   if(solids.some(t=>t.kind==='CERCA'&&t!==o&&gap(t,(x+m.x)/2,(z+m.z)/2)<l/2&&
      (Math.abs(t.c*o.c+t.s*o.s)<.93||Math.abs((t.x-o.x)*o.c-(t.z-o.z)*o.s)>3)))continue;
   min=Math.abs(a);best={x,z};
  }
  return best;
 }
 function jump(){
  if(m.driving||m.jump)return;
  const target=vault(),p=target||{x:m.x,z:m.z};
  if(!target){
   for(let i=1;i<=12*m.stride;i++){
    const q=wheelPoint(m,0,i*1.7);
    if(!clear(q.x,q.z))break;
    Object.assign(p,q);
   }
  }else m.angle=Math.atan2(p.x-m.x,p.z-m.z);
  m.jump={from:{x:m.x,z:m.z,y:m.height},to:{...p,y:height(p.x,p.z)},vault:!!target,t:0};
 }
 function move(dt,h,v){
  m.time+=dt;
  m.land=Math.max(0,m.land-dt*5);
  if(m.jump){
   const j=m.jump,a=j.from,b=j.to;
   j.t=Math.min(1,j.t+dt/(j.vault?.88:.63));
   const t=clamp((j.t-.12)/.8,0,1);
   m.x=a.x+(b.x-a.x)*t;m.z=a.z+(b.z-a.z)*t;
   m.air=4*t*(1-t);
   m.height=a.y+(b.y-a.y)*t+m.air*U*(j.vault?1.48:.77);
   m.stride=0;
   if(j.t===1){m.jump=null;m.land=1}
   return;
  }
  const len=Math.hypot(h,v),speed=Math.min(1,len);
  const x0=m.x,z0=m.z;
  if(len>.05){
   const angle=Math.atan2(v+h,v-h),diff=angle-m.angle;
   m.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*21));
   const step=dt*speed*U*4.1,dx=step*Math.sin(angle),dz=step*Math.cos(angle);
   if(clear(m.x+dx,m.z+dz)){m.x+=dx;m.z+=dz}
   else if(clear(m.x+dx,m.z))m.x+=dx;
   else if(clear(m.x,m.z+dz))m.z+=dz;
  }
  const dist=Math.hypot(m.x-x0,m.z-z0);
  m.stride+=(Math.min(1,dist/(U*dt*3.1||1))-m.stride)*(1-Math.exp(-dt*19));
  m.phase+=dist/U*2.85;
  m.height=height(m.x,m.z);
 }
 return {m,exit,near,vault,jump,move,clear};
}
