import { roadX, cliffEdge, MAP } from './terrain.js';

// Objetos estáticos: el render del mapa y las colisiones usan este mismo plano.
let seed=82191;
const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
export const trees=[];
for(let i=0;i<780;i++){
  const x=-900+random()*1800,z=-1000+random()*2000;
  if(Math.abs(x-roadX(z))<98 || Math.abs(z)<125) continue;
  if(z>330&&x<cliffEdge(z)+62)continue;
  if((x>-245&&x<-105&&z>-890&&z<-745)||(x>100&&x<255&&z>815&&z<965))continue;
  if(random()<.57) continue;
  if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<68))continue;
  trees.push({x,z,height:59+random()*28,canopy:29+random()*12,trunk:4+random()*2});
}
export const houses=[
  {x:-185,z:-820,width:100,length:78,height:39,label:'CASA',roof:'#ba664e'},
  {x:185,z:900,width:110,length:82,height:44,label:'MIRADOR',roof:'#ad7950'}
];
export const fences=[];
export const bridgeRails=[];
function span(list,x,z,X,Z,steps){
  for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps;
    list.push({x1:x+(X-x)*a,z1:z+(Z-z)*a,x2:x+(X-x)*b,z2:z+(Z-z)*b});
  }
}
for(const side of [-1,1]){
  for(const z of [-86,86])span(fences,side*52+roadX(z),z,side*950,z,36);
  for(let z=-86;z<86;z+=12){
    const end=Math.min(z+12,86);
    span(bridgeRails,roadX(z)+side*52,z,roadX(end)+side*52,end,1);
  }
}
for(let z=330;z<1050;z+=12)span(fences,cliffEdge(z)+3,z,cliffEdge(z+12)+3,z+12,1);
span(fences,-950,330,cliffEdge(330)+3,330,36);

export const solids=[
  ...trees.map(t=>({...t,w:t.trunk,l:t.trunk,kind:'ÁRBOL'})),
  ...houses.map(h=>({...h,w:h.width/2,l:h.length/2,kind:'CASA'})),
  ...[...fences,...bridgeRails].map(f=>({
    x:(f.x1+f.x2)/2,z:(f.z1+f.z2)/2,w:2,l:Math.hypot(f.x2-f.x1,f.z2-f.z1)/2+1,
    angle:Math.atan2(f.x2-f.x1,f.z2-f.z1),kind:'CERCA'
  }))
];
for(const o of solids){
  o.c=Math.cos(o.angle||0);o.s=Math.sin(o.angle||0);
}
// Separating axis test between the oriented vehicle footprint and each nearby solid.
export function contact(x,z,angle=0,vehicle){
  const w=vehicle?.w??11,l=vehicle?.l??29.5;
  const c=Math.cos(angle),s=Math.sin(angle);
  const other=vehicle?.other;
  for(let i=other?-1:0;i<solids.length;i++){
    const o=i<0?{x:other.x,z:other.z,w:other.w,l:other.l,c:Math.cos(other.angle),s:Math.sin(other.angle),kind:other.quad?'CUADRA':'CARRO'}:solids[i];
    const dx=x-o.x,dz=z-o.z;
    if(Math.abs(dx)>o.w+o.l+w+l||Math.abs(dz)>o.w+o.l+w+l)continue;
    let overlap=Infinity,nx,nz;
    for(const [a,b] of [[c,-s],[s,c],[o.c,-o.s],[o.s,o.c]]){
      const d=dx*a+dz*b;
      const penetration=w*Math.abs(a*c-b*s)+l*Math.abs(a*s+b*c)
        +o.w*Math.abs(a*o.c-b*o.s)+o.l*Math.abs(a*o.s+b*o.c)-Math.abs(d);
      if(penetration<overlap){overlap=penetration;nx=a*Math.sign(d);nz=b*Math.sign(d)}
      if(overlap<=0)break;
    }
    if(overlap>0)return {nx,nz,overlap,kind:o.kind};
  }
  return null;
}
export function hitsObstacle(x,z,angle){return contact(x,z,angle)?.kind||null}
