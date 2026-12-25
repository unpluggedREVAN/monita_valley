// An endless ridge, measured in metres. All moving layers share the wheel odometer.
function mainMenu(){
 const sin=Math.sin,cos=Math.cos,angle=3.04,a=sin(angle),b=cos(angle);
 const v={quad:true,x:0,z:0,speed:40,angle},period=48,px=80;
 const rise=t=>.115*t+.17*sin(t*Math.PI/4)+.032*sin(t*Math.PI)+.009*sin(t*Math.PI*2.5);
 const ground=(x,z)=>({type:'dirt',height:U*rise((a*x+b*z)/U)});
 const drive=scenicDrive(ground,{maxX:1e6,maxZ:1e6},()=>null);
 let s=0,total=0,active=false;
 const paintValley=makeValley();
 const opening=$id('opening'),guide=$id('guide');
 function show(on){
  if(active===on)return;
  active=on;opening.hidden=!on;
  document.body.classList.toggle('opening',on);
  keys.clear();releaseStick();touches.clear();
  if(on){
   if(mission)exitMission();
   setView(false);sound.music('tarde');sound.tick(mon,car,true);
  }else{
   place=0;select.value='0';
   if(debug)ui.debug.click();
   magnify(1/targetZoom);zoom=targetZoom;
   reset();last=performance.now();
  }
 }
 $id('home').onclick=()=>show(true);
 $id('play').onclick=()=>show(false);
 $id('listen').onclick=()=>sound.panel.showModal();
 $id('how').onclick=()=>guide.showModal();
 guide.querySelector('button').onclick=()=>guide.close();
 window.addEventListener('keydown',e=>{
  if(!active)return;
  e.stopImmediatePropagation();
  if(e.key==='Enter'&&!guide.open&&e.target.tagName!=='BUTTON')show(false);
 },true);
 window.addEventListener('wheel',e=>{if(active)e.stopImmediatePropagation()},true);
 show(true);
 let seed=1643;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const tile=document.createElement('canvas');tile.width=period*px;tile.height=16*px;
 const c=tile.getContext('2d'),im=c.createImageData(tile.width,tile.height);
 const noise=Float32Array.from({length:256*256},()=>rand()-.5);
 function n(x,y){
  const i=x|0,j=y|0,u=x-i,f=y-j,k=i&255,l=(i+1)&255,m=(j&255)*256,h=((j+1)&255)*256;
  return (noise[m+k]*(1-u)+noise[m+l]*u)*(1-f)+(noise[h+k]*(1-u)+noise[h+l]*u)*f;
 }
 for(let y=0,i=0;y<tile.height;y++)for(let x=0;x<tile.width;x++,i+=4){
  const t=x/tile.width*256,z=y/px-3.6;
  const grain=rand()-.5,lo=n(t*.25,y*.017),hi=n(t*2,y*.14);
  const edge=Math.abs(z+.1*sin(t*.19635))+.4*lo+.18*hi+.08*grain;
  const grass=Math.min(1,Math.max(0,(edge-2.14)*6));
  const track=Math.max(0,1-Math.abs(Math.abs(z+.07*sin(t*.3927))-.73)*2.2);
  const tone=grain*41+hi*32+lo*29+n(t*.0625,y*.004)*26+track*15;
  im.data[i]=190+tone-100*grass;im.data[i+1]=152+tone-36*grass;im.data[i+2]=106+tone-68*grass;im.data[i+3]=255;
 }
 c.putImageData(im,0,0);
 for(let i=0;i<17000;i++){
  const x=rand()*tile.width,y=(1.5+rand()*4.2)*px,r=rand()**4*4+.4;
  c.fillStyle=rand()<.56?'#60402d50':'#fff4ca87';c.fillRect(x,y,r,r*.73);
 }
 for(let i=0;i<55000;i++){
  const x=rand()*tile.width,y=(rand()<.23?rand()*1.46:5.74+rand()**2*6)*px;
  c.fillStyle=['#485017','#9da939','#748628','#bfc870','#354e1f'][i%5];
  c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*10-5,y-2-rand()*10);c.lineTo(x+2,y);c.fill();
 }
 // Small layered leaf clusters and sunlit roadside grasses, painted once.
 const bushes=Array.from({length:7},(_,i)=>{
  const spr=document.createElement('canvas');spr.width=180;spr.height=138;
  const g=spr.getContext('2d');
  for(let j=0;j<1200;j++){
   const t=rand()*6.283,r=Math.sqrt(rand()),x=r*cos(t),y=r*sin(t);
   const light=32-22*y+rand()*17+i*2;
   g.fillStyle='hsl('+(74+i*4+rand()*12)+' 53% '+light*.64+'%)';
   g.beginPath();g.ellipse(90+79*x,70+57*y,3+rand()*7,2+rand()*2,t+.5,0,6.29);g.fill();
  }
  return spr;
 });
 const plants=Array.from({length:440},(_,i)=>({t:rand()*period,z:i<130?-3.6+rand()*.65:2.65+rand()*7,r:.3+rand()*.9,index:i%7})).sort((p,q)=>p.z-q.z);
 function draw(dt){
  drive(v,{gas:v.speed<41+6*sin(total*.23)},dt);
  const next=(v.x*a+v.z*b)/U;
  total+=next-s;s=next;
  if(s>=period){s-=period;v.x=a*s*U;v.z=b*s*U;v.height-=.115*period*U;for(const w of v.wheels)w.height-=.115*period*U}
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const tall=w/h<.8,X=w*(tall?.59:.72),Y=h*(tall?.554:.647)+sin(total*.41)*h*.009;
  const S=Math.max(w/14,h/(tall?11.5:9)),scale=S/(k*U*Math.SQRT2);
  paintValley(ctx,w,h,total);
  const dx=(a-b)/Math.SQRT2,dy=(a+b)*1.28/(d*Math.SQRT2),cx=(-b-a)/Math.SQRT2,cy=(a-b)*1.28/(d*Math.SQRT2);
  const roadY=t=>dy*(t-s)-Math.SQRT2/d*(rise(t)-rise(s));
  const pt=(t,z)=>[X+S*((t-s)*dx+z*cx),Y+S*(roadY(t)+z*cy)];
  ctx.save();ctx.translate(X,Y);ctx.scale(S,S);
  for(let j=Math.floor((s-16)*4);j<(s+16)*4;j++){
   const t=j/4,Y0=roadY(t);
   ctx.save();ctx.transform(dx,(roadY(t+.25)-Y0)*4,cx,cy,(t-s)*dx,Y0);
   ctx.drawImage(tile,((t%period+period)%period)*px,0,px/4,tile.height,0,-3.6,.267,16);ctx.restore();
  }
  ctx.restore();
  for(const p of plants){
   const t=p.t+Math.round((s-p.t)/period)*period,[x,y]=pt(t,p.z),r=p.r*S;
   if(x<-r||x>w+r||y<-r||y>h+r)continue;
   ctx.drawImage(bushes[p.index],x-r*.53,y-r*.65,r*1.06,r*.82);
  }
  for(let i=Math.floor(s/3)-5;i<=s/3+5;i++){
   const [x,y]=pt(3*i,-2.63),[u,vv]=pt(3*i+3,-2.63),l=S*.9;
   ctx.lineWidth=S*.054;ctx.strokeStyle='#55351b45';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.55*l,y+.27*l);ctx.stroke();
   ctx.lineWidth=S*.062;ctx.strokeStyle='#433d2e';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-S*.028,y-l);ctx.stroke();
   ctx.lineWidth=S*.014;ctx.strokeStyle='#b69369';ctx.stroke();
   for(const f of [.35,.62,.88]){
    ctx.lineWidth=S*.011;ctx.strokeStyle='#272f24';ctx.beginPath();ctx.moveTo(x,y-f*l);ctx.quadraticCurveTo((x+u)/2,(y+vv)/2-f*l+.074*S,u,vv-f*l);ctx.stroke();
   }
  }
  // Dust disperses behind both rear tires, phased by distance rather than frame rate.
  for(let i=0;i<22;i++){
   const t=(total*.42+i/22)%1,r=S*(.08+t*.45);
   const [x,y]=pt(s-.72-2.5*t,(i%2?1:-1)*.45+t*sin(i*9.3)*.38);
   const puff=ctx.createRadialGradient(x,y,0,x,y,r);
   puff.addColorStop(0,'rgba(255,226,177,'+(.32*(1-t))+')');
   puff.addColorStop(1,'rgba(255,226,177,0)');
   ctx.fillStyle=puff;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  const q={...v,x:0,z:0,height:0,wheels:v.wheels.map(w=>({...w,height:w.height-v.height}))};
  renderer.draw(null,null,null,{landscape:true,width:w,height:h,scale,offsetX:X-3072*scale,offsetY:Y-2304*scale});
  const model=quadMesh(q,U,rigidPose(q.body,q),rigidPose(q,q));
  renderer.actor(model.mesh,q,0);
  const pose=rigidPose(q.body,q);
  for(const pet of friends.pets){
   const rider={...pet,slot:pet.cat?0:1,aboard:q,time:total*.25,speed:0,happy:0,phase:0};
   renderer.actor(animalMesh(rider,U,pose),q,0);
  }
  renderer.actor(monicaMesh({ride:model.ride,angle,stride:0,phase:0,land:0,air:0,time:total*.25},U,ground),q,0);
 }
 return {draw,get active(){return active}};
}
