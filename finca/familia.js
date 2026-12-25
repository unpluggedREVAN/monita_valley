export function family(U,surfaceAt,clear){
 const people=[
  {role:'papa',name:'Papi',size:1.075,pace:1.15,route:[[.1,2.6],[2.7,3.1],[1.4,5.8],[.25,9.2],[-2.3,9.1],[.15,8.3],[.4,5.1]]},
  {role:'mama',name:'Mami',size:.97,pace:1.01,route:[[-83,32],[-87,31],[-89,26],[-89,17],[-89,26],[-87,32],[-82,34]]},
  {role:'abuela',name:'Abuela',size:.85,pace:.72,route:[[108,-9.4],[111,-8.8],[114,-10.8],[112,-10.4],[108,-9.8],[106,-10.7]]}
 ];
 function reset(){
  for(const p of people){
   const [x,z]=p.route[0];
   Object.assign(p,{x:x*U,z:z*U,height:surfaceAt(x*U,z*U).height,angle:.55,time:0,phase:0,stride:0,air:0,land:0,wait:3,index:1,dir:1,talk:0});
  }
 }
 function near(m){
  if(m.driving||m.jump)return null;
  return people.find(p=>{
   const dx=p.x-m.x,dz=p.z-m.z;
   if(Math.hypot(dx,dz)>2*U)return false;
   for(let i=1;i<10;i++)if(!clear(m.x+dx*i/10,m.z+dz*i/10))return false;
   return true;
  });
 }
 function update(dt,m,speaker){
  for(const p of people){
   p.time+=dt;
   p.talk+=((speaker===p?1:0)-p.talk)*(1-Math.exp(-9*dt));
   const [a,b]=p.route[p.index],dx=a*U-p.x,dz=b*U-p.z,d=Math.hypot(dx,dz);
   const facing=p===speaker||(!m.driving&&Math.hypot(p.x-m.x,p.z-m.z)<2.1*U);
   const delta=(facing?Math.atan2(m.x-p.x,m.z-p.z):Math.atan2(dx,dz))-p.angle;
   p.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*6));
   let moving=false;
   if(!facing){
    p.wait=Math.max(0,p.wait-dt);
    if(p.wait===0){
     const step=Math.min(d,dt*p.pace*U),x=p.x+dx*step/(d||1),z=p.z+dz*step/(d||1);
     if(d<.05*U||!clear(x,z)){
      if(d>=.05*U)p.dir*=-1;
      p.index=(p.index+p.dir+p.route.length)%p.route.length;
      p.wait=1.3+(p.index%3)*.83;
     }else{
      p.x=x;p.z=z;p.height=surfaceAt(x,z).height;
      p.phase+=step/(U*p.size)*4.55;moving=true;
     }
    }
   }
   p.stride+=((moving?.62:0)-p.stride)*(1-Math.exp(-dt*12));
  }
 }
 reset();
 return {people,reset,near,update};
}
