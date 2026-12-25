export function mix3(a,b,k){return a.map((v,i)=>v+(b[i]-v)*k)}
export function unit3(a){const length=Math.hypot(...a)||1;return a.map(v=>v/length)}
export function perpendicular(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
// Circular sections perpendicular to a limb, axle or rail.
export function tubes(point,tri){
 return function tube(a,b,r,R,col,n=8,spin=0){
  const dir=unit3(b.map((v,i)=>v-a[i]));
  const u=unit3(perpendicular(dir,Math.abs(dir[0])>.94?[0,1,0]:[1,0,0])),v=perpendicular(dir,u);
  const A=point(...a),B=point(...b);
  let p,q;
  for(let i=0;i<=n;i++){
   const angle=spin+i*2*Math.PI/n,c=Math.cos(angle),s=Math.sin(angle);
   const w=u.map((x,j)=>x*c+v[j]*s);
   const x=point(...a.map((t,j)=>t+w[j]*r)),y=point(...b.map((t,j)=>t+w[j]*R));
   if(i){tri(p,x,y,col);tri(p,y,q,col);tri(A,x,p,col);tri(B,q,y,col)}
   p=x;q=y;
  }
 };
}
// Two equal, rigid segments with a preferred direction for the joint.
export function hinge(a,b,pole,L){
 const ab=b.map((x,i)=>x-a[i]),dir=unit3(ab),bend=unit3(perpendicular(perpendicular(dir,pole),dir));
 const offset=Math.sqrt(Math.max(0,L*L-Math.hypot(...ab)**2/4));
 return mix3(a,b,.5).map((x,i)=>x+bend[i]*offset);
}
