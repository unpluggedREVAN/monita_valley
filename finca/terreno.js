export const U=11.4;
export function makeFarm(data){
 const {axis,height,routes,yard=[]}=data;
 const wear=new Set((data.drive??[]).map(([i,j])=>i*128+j));
 const solids=data.solids.map(o=>({...o,x:o.x*U,z:o.z*U,w:o.w*U,l:o.l*U,c:Math.cos(o.angle),s:Math.sin(o.angle)}));
 const MAP={width:6144,height:4608,maxX:137*U,maxZ:99*U};
 const segments=routes.flatMap(([pts,width],index)=>pts.slice(1).map(([X,Z],i)=>{
   const [x,z]=pts[i],a=X-x,b=Z-z;
   return {x,z,a,b,l:a*a+b*b,width,index}
 }));
 function inYard(x,z){
   if(Math.abs(x+81)>16||Math.abs(z-20)>21)return false;
   let inside=false;
   for(let i=0,j=yard.length-1;i<yard.length;j=i++){
     const [a,b]=yard[i],[c,d]=yard[j];
     if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside;
   }
   return inside;
 }
 function cell(x){
   let a=0,b=axis.length-1;
   while(b-a>1){const m=(a+b)>>1;if(axis[m]>x)b=m;else a=m}
   return a;
 }
 function surfaceAt(X,Z){
   const x=X/U,z=Z/U,i=cell(x),j=cell(z);
   const u=(x-axis[i])/(axis[i+1]-axis[i]),v=(z-axis[j])/(axis[j+1]-axis[j]);
   const h=height[j][i]*(1-Math.max(u,v))+height[j+1][i+1]*Math.min(u,v)
    +(u>v?height[j][i+1]*(u-v):height[j+1][i]*(v-u));
   let type=inYard(x,z)?'dirt':'grass';
   if(Math.abs(x)<12&&z>=0&&z<19&&wear.has(Math.round(x*5)*128+Math.round(z*5)))type='dirt';
   for(const p of segments){
     if(p.index===1&&data.drive)continue;
     const a=x-p.x,b=z-p.z,t=Math.min(1,Math.max(0,(a*p.a+b*p.b)/p.l));
     const k=p.index===2?Math.max(0,Math.min(1,(44-p.z-p.b*t)/13)):0;
     const radius=p.width+2.9*k*k*(3-2*k);
     if((a-p.a*t)**2+(b-p.b*t)**2<=radius**2){type=p.index===2?'dirt':'road';break}
   }
   if(Math.abs(x-z)>261||Math.abs(.671*(x+z)-1.049*h)>188)type='void';
   return {height:h*U,type};
 }
 const k=6144/(410*U*Math.SQRT2),d=Math.sqrt(2+1.28**2);
 function project(x,y,z){return {x:3072+k*(x-z),y:2304+k*(1.28*(x+z)-2*y)/d}}
 return {solids,MAP,surfaceAt,project}
}
