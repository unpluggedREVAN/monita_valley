import {tubes} from './articulaciones.js';
export function cowMesh(p,U){
 const out=[],c=Math.cos(p.angle),s=Math.sin(p.angle),{sin,cos,PI}=Math;
 const coat=[[.985,.942,.816],[.735,.39,.2],[.953,.824,.598]][p.id];
 const spot=[[.186,.151,.147],[1,.945,.83],[.534,.285,.15]][p.id];
 const dark=[.135,.097,.093],nose=[.98,.596,.558],ivory=[1,.96,.785];
 const point=(x,y,z)=>[(x*c+z*s)*U,y*U,(z*c-x*s)*U];
 function tri(a,b,d,col){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
  const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
  const k=.83+.28*(-.56*X+.79*Y+.19*Z)/(Math.hypot(X,Y,Z)||1);
  for(const q of [a,b,d])out.push(...q,col[0]*k,col[1]*k,col[2]*k);
 }
 const tube=tubes(point,tri);
 function oval(x,y,z,w,h,l,col,n=9){
  let last;
  for(let j=0;j<=6;j++){
   const a=PI*(j/6-.5),row=[];
   for(let i=0;i<n;i++){
    const b=i*2*PI/n;
    row.push(point(x+w*sin(b)*cos(a),y+h*sin(a),z+l*cos(b)*cos(a)));
   }
   if(j)for(let i=0;i<n;i++){
    const k=(i+1)%n;
    if(j>1)tri(last[i],last[k],row[k],col);
    if(j<6)tri(last[i],row[k],row[i],col);
   }
   last=row;
  }
 }
 const y=.887+.024*sin(p.time*2)+.037*p.speed*sin(p.step*2);
 const graze=(1-p.speed)*(.5+.5*sin(p.time*1.5+p.id*2)),h=y+.32-.75*graze;
 oval(0,y,0,.437,.49,.91,coat,12);
 oval(.11,y+.19,-.405,.32,.271,.344,spot);
 oval(-.221,y+.16,.219,.226,.255,.31,spot);
 oval(0,y-.394,-.365,.207,.145,.183,nose);
 tube([0,y,.46],[0,h,.956],.352,.222,coat);
 oval(0,h,.943,.315,.337,.318,coat);
 oval(0,h-.135,1.177,.297,.171,.18,nose);
 for(const side of [-1,1]){
  for(const dir of [-1,1]){
   const phase=p.step+(side===dir?PI:0),x=side*.237,z=dir*.546;
   const foot=z+.2*p.speed*sin(phase),lift=.12*p.speed*Math.max(0,cos(phase));
   tube([x,lift+.1,foot],[x,y-.19,z],.082,.136,coat);
   tube([x,lift,foot+.024],[x,.142+lift,foot],.11,.091,dark);
  }
  tube([side*.183,h+.213,.927],[side*.263,h+.414,.88],.079,.014,ivory);
  oval(side*.331,h+.138,.951,.169,.088,.098,spot);
  oval(side*.367,h+.151,1.012,.09,.043,.048,nose);
  if(side===-1)oval(-.165,h+.08,1.134,.124,.144,.092,spot);
  oval(side*.172,h+.077,1.202,.049,.058,.037,dark);
  oval(side*.162,h+.096,1.233,.014,.014,.009,ivory,6);
  oval(side*.116,h-.126,1.34,.041,.023,.02,dark,7);
 }
 const tail=.217*sin(p.time*3);
 tube([0,y+.14,-.786],[tail,.465,-.981],.039,.021,coat);
 oval(tail,.416,-.983,.064,.103,.062,dark,6);
 tube([.45,h+.106,1.04],[.45,h-.008,1.04],.047,.051,[1,.672,.14]);
 return new Float32Array(out);
}
