// Timers are independent of the simulation step and of the other companion.
export function companions(U,surfaceAt,clear){
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const pt=p=>({x:p.x,z:p.z});
 const pets=[
  {name:'Harry',cat:true,route:[[-4.1,3.3],[-6.1,5.8],[-5.8,9.2],[-2.8,8.4],[-3.9,5.4]]},
  {name:'Lucas',cat:false,route:[[2.1,14.4],[4.7,16],[7,12],[6.9,9.9],[2.6,12.1]]}
 ];
 function reset(){
  for(const p of pets){
   p.path=p.route.map(([x,z])=>({x:x*U,z:z*U}));
   Object.assign(p,p.path[0],{fixed:false,aboard:null,slot:null,leaving:false,until:0,pause:3,index:1,time:0,phase:0,speed:0,angle:.76,trail:[],home:[],happy:0});
   p.height=surfaceAt(p.x,p.z).height;
  }
 }
 function visible(a,b,under=false){
  const n=Math.ceil(distance(a,b)/(U*.19));
  for(let i=1;i<=n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,under))return false;
  return true;
 }
 function near(m){
  if(m.driving||m.jump)return null;
  let closest=null,r=1.58*U;
  for(const p of pets){
   if(p.aboard)continue;
   const d=distance(p,m);
   if(d<1.58*U&&(!closest||(!p.until&&closest.until)||(!!p.until===!!closest.until&&d<r))&&visible(p,m)){closest=p;r=d}
  }
  return closest;
 }
 function pet(p,m,now){
  p.leaving=false;p.until=now+60000;p.happy=1.25;p.trail=[pt(m)];p.pause=0;
  p.angle=Math.atan2(m.x-p.x,m.z-p.z);
  m.angle=p.angle+Math.PI;
 }
 // A seat belongs to the same animal for the entire ride, even after expiry.
 function board(vehicle,now){
  pets.forEach((p,slot)=>{
   if(p.until<=now||p.aboard)return;
   Object.assign(p,{aboard:vehicle,slot,happy:0,speed:0,trail:[],home:[],looking:false});
  });
 }
 function landing(vehicle,person){
  const result=[];
  for(const p of pets.filter(a=>a.aboard===vehicle)){
   let pos;
   for(const radius of [.93,1.24,.73,1.51]){
    for(let i=0;i<16;i++){
     const angle=vehicle.angle+(p.slot?Math.PI:0)+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8;
     const q={x:person.x+radius*U*Math.sin(angle),z:person.z+radius*U*Math.cos(angle)};
     if(!visible(person,q)||result.some(a=>distance(a,q)<.78*U)||pets.some(a=>!a.aboard&&distance(a,q)<.71*U))continue;
     pos=q;break;
    }
    if(pos)break;
   }
   if(!pos)return null;
   result.push({...pos,p});
  }
  return result;
 }
 function unload(spots,m,now){
  for(const {p,x,z} of spots){
   const expired=now>=p.until;
   Object.assign(p,{x,z,height:surfaceAt(x,z).height,aboard:null,slot:null,
    until:expired?0:p.until,leaving:expired,pause:expired?.35:0,trail:[],home:[],
    angle:Math.atan2(m.x-x,m.z-z)});
   // Start a separate stroll around the drop-off rather than retracing the drive.
   const walk=[{x,z}];
   for(let i=0;i<12;i++){
    const a=p.angle+Math.PI+(p.cat?1:-1)*i*Math.PI/6;
    for(const radius of [3.8,2.3,1.1]){
     const q={x:x+U*radius*Math.sin(a),z:z+U*radius*Math.cos(a)};
     if(visible(p,q)){walk.push(q,{x,z});break}
    }
   }
   p.path=walk;p.index=walk.length>1?1:0;
  }
 }
 // Keep a winding path back through gates. A clear shortcut drops stale points.
 function record(path,target){
  const last=path.at(-1);
  if(!last||distance(last,target)>.38*U)path.push(pt(target));
 }
 function update(dt,now,m,vehicle){
  const owner=m.driving?vehicle:m;
  for(const p of pets){
   p.time+=dt;p.happy=Math.max(0,p.happy-dt);
   if(p.aboard||p.fixed)continue;
   if(p.until&&now>=p.until){p.until=0;p.leaving=true;p.trail=[];p.pause=.5}
   const following=p.until>now,d=distance(p,owner);
   let target,speed=0,stop=.17*U;
   if(following){
    const lead=m.driving?(vehicle.quad?2.2:3.8):(p.cat?.94:1.19);
    const offset=(p.cat?-1:1)*.46*U;
    let dest={x:owner.x+Math.cos(owner.angle)*offset,z:owner.z-Math.sin(owner.angle)*offset};
    if(m.driving){
     const gap=lead*U;
     dest.x-=gap*Math.sin(owner.angle);dest.z-=gap*Math.cos(owner.angle);
    }
    if(!clear(dest.x,dest.z,true))dest=pt(owner);
    record(p.trail,dest);
    while(p.trail.length>1&&distance(p,p.trail[0])<.45*U)p.trail.shift();
    if(d<12*U&&visible(p,dest,true)){target=dest;p.trail=[pt(dest)];stop=(m.driving?.45:lead)*U}
    else target=p.trail[0];
    speed=Math.min(m.driving?6.9:5.3,1.2+distance(p,target)/U*1.8);
    if(!m.driving&&d<.79*U)speed=0;
    if(p.happy>0&&!m.driving){
     target=owner;stop=.93*U;speed=d>stop?2.5:0;
    }
    record(p.home,p);
   }else{
    while(p.home.length&&distance(p,p.home.at(-1))<.35*U)p.home.pop();
    p.pause=Math.max(0,p.pause-dt);
    target=p.home.at(-1)||p.path[p.index];
    speed=p.home.length?3.3:p.cat?.78:1.14;
    if(!p.home.length&&distance(p,target)<.25*U){
     p.index=(p.index+1)%p.path.length;p.pause=p.cat?3.2:2.4;
    }
    if(d>2*U)p.leaving=false;
    if(p.pause||(!p.leaving&&!m.driving&&d<1.76*U))speed=0;
   }
   p.looking=d<2*U&&!m.driving;
   const other=pets[p.cat?1:0];
   let angle=Math.atan2(target.x-p.x,target.z-p.z);
   if(distance(p,target)<=stop)speed=0;
   if(!speed&&d<2*U)angle=Math.atan2(owner.x-p.x,owner.z-p.z);
   const turn=angle-p.angle;
   p.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*10));
   const step=Math.min(speed*dt*U,distance(p,target)),under=following||p.home.length>0;
   let moved=0;
   if(step>0){
    for(const delta of [0,.55,-.55,1.13,-1.13]){
     const x=p.x+Math.sin(angle+delta)*step,z=p.z+Math.cos(angle+delta)*step;
     if(!clear(x,z,under)||(!other.aboard&&Math.hypot(other.x-x,other.z-z)<.59*U))continue;
     p.x=x;p.z=z;moved=step;break;
    }
    if(!moved&&!under)p.index=(p.index+1)%p.path.length;
   }
   p.phase+=moved/U*(p.cat?8:9);
   p.speed+=(Math.min(1,moved/(dt*U||1))-p.speed)*(1-Math.exp(-dt*18));
   p.height=surfaceAt(p.x,p.z).height;
  }
 }
 reset();
 return {pets,reset,near,pet,update,board,landing,unload};
}
