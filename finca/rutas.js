export const hidingPlaces=[
 [-7,6,'A la izquierda del corredor'],[8,4,'Junto a la cochera'],[-7,-24,'Cerca de la Bodega'],
 [-28,22,'En el potrero camino a la Galera nueva'],[-88,29,'A un lado de la Galera nueva'],
 [-74,14,'Detrás de la Galera nueva'],[67,-18,'Junto a la Galera'],
 [109,-7,'En el jardín de la abuela'],[81,12,'Cerca del Portón abuela'],
 [-112,89,'Por el Portón de abajo'],[32,5,'En el potrero de las vacas'],[2,27,'Al otro lado del camino de la casa']
];
export function drawHides(random=Math.random){
 const choices=hidingPlaces.slice();
 for(let i=choices.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [choices[j],choices[i]]=[choices[i],choices[j]];
 }
 return choices.slice(0,5);
}
export function ranchRoutes(data,U,surfaceAt,clear=()=>true){
 const main=data.routes[0][0];
 const race=main.filter(([x])=>x>=-124&&x<=89).map(([x,z])=>({x:x*U,z:z*U}));
 const trail=[...data.routes[3][0].slice(0,-1).reverse(),[94,5],...main.filter(([x])=>x>=-72&&x<=89).reverse(),[-73,50],[-78,36],[-79,32]];
 const legs=[];
 let length=0;
 for(let i=1;i<trail.length;i++){
  const [x,z]=trail[i-1],dx=trail[i][0]-x,dz=trail[i][1]-z,len=Math.hypot(dx,dz);
  legs.push({x,z,dx,dz,len,start:length});length+=len;
 }
 function sample(at,lane=0){
  const l=legs.find(l=>at<l.start+l.len)||legs.at(-1);
  const t=(at-l.start)/l.len;
  return {x:(l.x+t*l.dx-lane*l.dz/l.len)*U,z:(l.z+t*l.dz+lane*l.dx/l.len)*U,angle:Math.atan2(l.dx,l.dz)};
 }
 function nearest(m){
  let best=Infinity,at=0;
  for(const l of legs){
   const dx=m.x/U-l.x,dz=m.z/U-l.z;
   const t=Math.max(0,Math.min(1,(dx*l.dx+dz*l.dz)/(l.len*l.len)));
   const d=Math.hypot(dx-l.dx*t,dz-l.dz*t);
   if(d<best){best=d;at=l.start+t*l.len}
  }
  return {at,best};
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)/U;
 const cows=[0,1,2].map(id=>({id}));
 function reset(active=false){
  cows.forEach((p,i)=>{
   const [a,b]=[[24,3],[31,-4],[38,5]][i];
   const at=6-i*2.65;
   Object.assign(p,active?sample(at):{x:a*U,z:b*U,angle:.7+i},{a,b,at,lane:0,called:false,away:0,side:i===1?-1:1,step:0,time:i*2.7,attention:0,done:false,speed:0});
   p.height=surfaceAt(p.x,p.z).height;
  });
 }
 function nearby(m){
  return cows.filter(p=>!p.done&&distance(p,m)<5.6).sort((a,b)=>a.attention-b.attention||distance(a,m)-distance(b,m))[0];
 }
 function tick(dt,m,active){
  const lead=active&&nearest(m);
  for(const p of cows){
   p.time+=dt;
   let moved=0;
   if(active&&!p.done){
    const prev=p.attention;
    p.attention=Math.max(0,prev-dt);
    if(prev){
     p.called=true;p.away=0;
     if(!p.attention)p.side=p.id===0?-1:p.id===2?1:Math.sin(p.time)>0?1:-1;
    }
    // Each cow finds her own line and can pass another cow on the trail.
    const goal=length-[0,2.6,5.2][p.id],ahead=lead.at-p.at;
    const stray=!p.attention&&p.called;
    const activeStep=p.attention&&lead.best<9&&ahead<18&&ahead>0;
    const desired=lead.at>length-5?goal:Math.min(goal,lead.at-1.4-p.id*.8);
    const step=activeStep?Math.max(0,Math.min(desired-p.at,dt*(4.65-.11*p.id))):0;
    let lane=[-1.05,.12,1.12][p.id]+.18*Math.sin(p.at*.53+p.id);
    if(!p.called)lane=0;
    if(stray){
     p.away+=dt;
     lane=p.side*(3.3+1.1*Math.sin(p.away*.91+p.id));
    }
    const shift=Math.max(-dt*1.25,Math.min(dt*1.25,lane-p.lane));
    let at=p.at+step,side=p.lane+shift;
    const free=(a,b)=>{const v=sample(a,b);return clear(v.x,v.z)};
    if(!free(at,side)){
     if(stray&&p.away<2&&Math.abs(p.lane)<1.6)p.side*=-1;
     side=p.lane;
     if(!free(at,side)){
      at=p.at;side=p.lane-Math.sign(p.lane)*Math.min(Math.abs(p.lane),dt*1.6);
     }
    }
    // Smooth direction changes at corners without cutting across fences.
    const to=sample(at,side),dx=to.x-p.x,dz=to.z-p.z;
    const amount=Math.min(1,dt*5*U/(Math.hypot(dx,dz)||1));
    const x=p.x+amount*dx,z=p.z+amount*dz;
    if(clear(x,z)){
     moved=Math.hypot(x-p.x,z-p.z)/U;
     if(moved>.0001){
      const turn=Math.atan2(dx,dz)-p.angle;
      p.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*8);
     }
     Object.assign(p,{x,z,lane:side,at});
    }else p.lane*=.85;
    if(p.at>=goal-.01&&distance(p,sample(goal,p.lane))<.25)p.done=true;
   }else if(!active){
    const a=.19*p.time;
    const x=(p.a+1.68*Math.sin(a))*U,z=(p.b+.85*Math.sin(2*a))*U;
    moved=Math.hypot(x-p.x,z-p.z)/U;
    p.angle=Math.atan2(Math.cos(a),Math.cos(2*a));p.x=x;p.z=z;
   }
   p.speed+=(Math.min(1,moved/(dt*1.3||1))-p.speed)*Math.min(1,dt*9);
   p.step+=moved*3.2;p.height=surfaceAt(p.x,p.z).height;
  }
 }
 reset();return {race,cows,reset,tick,length,sample,nearby,nearest,distance};
}
