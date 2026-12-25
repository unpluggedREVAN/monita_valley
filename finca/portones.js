import {tubes} from './articulaciones.js';
export function makeGates(U,surfaceAt,solids){
 const gates=[[-124,91,1,-.09,7.5],[89,9,.8,-.6,7.1]].map(([x,z,a,b,width])=>{
  const len=Math.hypot(a,b),dx=a/len,dz=b/len;
  const leaves=[-1,1].map(sign=>{
   const o={kind:'PORTÓN',w:.083*U,l:(width/4-.03)*U,sign};
   solids.push(o);return o;
  });
  return {x:x*U,z:z*U,dx,dz,width:width*U,leaves,t:0,open:false,dir:1};
 });
 function position(g,t){
  g.t=t;
  const angle=t*t*(3-2*t)*Math.PI*.5;
  for(const o of g.leaves){
   const a=g.width*.5*o.sign;
   o.hx=g.x+a*g.dz;o.hz=g.z-a*g.dx;
   o.s=-o.sign*g.dz*Math.cos(angle)+g.dir*g.dx*Math.sin(angle);
   o.c=o.sign*g.dx*Math.cos(angle)+g.dir*g.dz*Math.sin(angle);
   o.x=o.hx+o.s*o.l;o.z=o.hz+o.c*o.l;
   o.height=surfaceAt(o.x,o.z).height;
  }
 }
 function reset(states=[]){
  gates.forEach((g,i)=>{
   const {dir=1,open=false,t=0}=states[i]||{};
   g.dir=dir;g.open=open;position(g,t);
   for(const o of g.leaves)o.cached=null;
  });
 }
 function local(g,p){
  const x=p.x-g.x,z=p.z-g.z;
  return {along:x*g.dx+z*g.dz,across:x*g.dz-z*g.dx};
 }
 function near(p){
  return gates.find(g=>{
   const {along,across}=local(g,p);
   return Math.abs(along)<(g.open?4.4:2.35)*U&&Math.abs(across)<g.width*.5+U;
  });
 }
 function toggle(g,p){
  if(g.t!==+g.open)return;
  if(!g.open){g.dir=local(g,p).along>0?-1:1;for(const o of g.leaves)o.cached=null}
  g.open=!g.open;
 }
 function tick(dt,actors){
  for(const g of gates){
   if(g.t===+g.open)continue;
   const old=g.t;
   position(g,Math.max(0,Math.min(1,g.t+(g.open?1:-1)*dt/1.22)));
   if(actors.some(a=>g.leaves.some(o=>{
    const x=a.x-o.x,z=a.z-o.z;
    if(Math.hypot(x,z)>o.l+4*U)return false;
    const c=Math.cos(a.angle),s=Math.sin(a.angle);
    return [[o.c,-o.s],[o.s,o.c],[c,-s],[s,c]].every(([i,j])=>
     Math.abs(i*x+j*z)<o.w*Math.abs(i*o.c-j*o.s)+o.l*Math.abs(i*o.s+j*o.c)
     +(a.w||3)*Math.abs(i*c-j*s)+(a.l||3)*Math.abs(i*s+j*c));
   }))){
    position(g,old);g.open=!g.open;return false;
   }
  }
  return true;
 }
 reset();return {gates,reset,near,toggle,tick,local};
}
export function gateMesh(o,U,surfaceAt){
 const out=[],length=2*o.l/U;
 const point=(x,y,z)=>{
  const X=(x*o.c+z*o.s)*U,Z=(-x*o.s+z*o.c)*U;
  return [X,y*U+surfaceAt(o.x+X,o.z+Z).height-o.height,Z];
 };
 const tube=tubes(point,(a,b,c,color)=>{
  const k=.75+.18*(a[1]>b[1]?1:0)+.12*(b[2]>c[2]?1:0);
  for(const v of [a,b,c])out.push(...v,...color.map(x=>x*k));
 });
 const metal=[.69,.75,.75],dark=[.32,.38,.37],l=length/2;
 for(const z of [-l,l])tube([0,.19,z],[0,1.58,z],.062,.062,metal);
 for(const h of [.2,.55,.9,1.24,1.57])tube([0,h,-l],[0,h,l],.047,.047,metal);
 tube([0,.21,-l],[0,1.56,l],.039,.039,dark);
 for(const h of [.33,1.46])tube([0,h-.08,-l],[0,h+.08,-l],.09,.09,dark);
 tube([0,.94,l-.29],[0,.94,l],.064,.064,[1,.64,.19]);
 return new Float32Array(out);
}
