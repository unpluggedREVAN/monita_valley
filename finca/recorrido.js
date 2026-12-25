const k=6144/(410*U*Math.SQRT2),d=Math.sqrt(2+1.28**2);
const renderer=new CarRenderer(document.querySelector('#car3d'),{
 width:4096,height:3072,bytes:depthData,units:U/64,origin:[3072,2304],projection:[k,k*1.28/d,k*2/d]
});
const truck={w:11,l:29.5},quad={quad:true,w:7.35,l:12.35,other:truck};
truck.other=quad;
let car=truck,quadModel;
let last=performance.now();
const points=[
 ['Casa',3.94,7.8,-.035],
 ['Galera nueva',-78,35,.28],
 ['Bodega',-6,-28,-.02],
 ['Galera',66,-17,.94],
 ['Casa de la abuela',103.4,-9.25,-.568],
 ['Portón de abajo',-130,91.7,1.68],
 ['Portón abuela',83.7,11.45,2.075]
];
const atvStart=points.length;
let place=0,parked=true,overview=false;
const foot=onFoot(car,solids,MAP,U,surfaceAt,wheelPoint,[truck,quad]),mon=foot.m;
const friends=companions(U,surfaceAt,foot.clear);
const relatives=family(U,surfaceAt,foot.clear),familyStart=atvStart+1+friends.pets.length;
const bubble=document.querySelector('#bubble');
let speaker=null;
function closeTalk(){
 speaker=null;bubble.hidden=true;
}
function talk(person){
 sound.cue('talk');speaker=person;favorite=null;love.innerHTML='';
 mon.angle=Math.atan2(person.x-mon.x,person.z-mon.z);
 document.querySelector('#speaker').textContent=person.name;
 offer(person);
 bubble.hidden=false;
}
bubble.querySelector('button').onclick=closeTalk;
const love=document.querySelector('#love'),altRide=document.querySelector('#altRide');
let favorite=null,loveEnd=0;
function cuddle(p){
 const now=performance.now();
 sound.cue(p.cat?'gato':'lucas');sound.cue('spark',1.09,.67);
 friends.pet(p,mon,now);
 favorite=p;loveEnd=now+2400;
 love.innerHTML=portrait(p.cat);
}
function mount(v){sound.cue(v.quad?'land':'door');car=v;friends.board(v,performance.now());switchMode(true)}
altRide.onclick=()=>{altRide.blur();const v=foot.near();if(v)mount(v)};
const stick=document.querySelector('#stick'),knob=stick.querySelector('i'),act=document.querySelector('#use'),hop=document.querySelector('#jump'),notice=document.querySelector('#notice');
const actionPath=act.querySelector('path'),carIcon=actionPath.getAttribute('d');
const gateIcon='M3 3v18m18-18v18M3 6h18M3 12h18M3 18h18M3 18L21 6';
const cowIcon='M6 8Q2 8 2 5q3 0 5 1m11 2q4 0 4-3-3 0-5 1M8 6 6 3m10 3 2-3M6 15V9Q6 5 12 5T18 9v6M9 10v1m6-1v1M9 14h6a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 1 0-7M10 17v1m4-1v1';
let joyX=0,joyY=0,pointer=null,noticeTimer,focus=null;
function releaseStick(){
 pointer=null;joyX=joyY=0;knob.style.transform='';
}
function steerStick(e){
 if(pointer!==e.pointerId)return;
 const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
 const rad=b.width*.31,n=Math.max(rad,Math.hypot(x,y));
 joyX=x/n;joyY=y/n;
 knob.style.transform='translate('+joyX*rad+'px,'+joyY*rad+'px)';
}
stick.onpointerdown=e=>{
 if(pointer!==null)return;
 e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);steerStick(e);
};
stick.onpointermove=steerStick;
stick.onlostpointercapture=e=>{if(pointer===e.pointerId)releaseStick()};
window.addEventListener('blur',releaseStick);
function say(message){
 clearTimeout(noticeTimer);notice.textContent=message;
 noticeTimer=setTimeout(()=>notice.textContent='',1700);
}
function switchMode(driving){
 actionPath.setAttribute("d",carIcon);closeTalk();act.classList.remove("talking");
 altRide.hidden=true;act.classList.remove('pet');
 if(driving){favorite=null;love.innerHTML=''}
 keys.clear();releaseStick();mon.driving=driving;parked=true;
 document.body.classList.toggle('walking',!driving);
 act.lastElementChild.textContent=driving?'Bajar':'Subir';
 notice.textContent='';
}
function use(keyboard=false){
 if(overview||mon.jump||result.open)return;
 if(specialUse())return;
 if(speaker)return closeTalk();
 if(!mission&&relatives.near(mon))return talk(relatives.near(mon));
 if(mon.driving){
  let spots;
  if(!foot.exit(car,p=>!!(spots=friends.landing(car,p))))return say(Math.hypot(car.speed,car.slide||0)>3?'Frená para bajar':'Buscá espacio para bajar');
  sound.cue(car.quad?'land':'door',.89);
  friends.unload(spots,mon,performance.now());
  quadModel=null;switchMode(false);
 }else if(keyboard&&foot.near()&&friends.near(mon)?.until)mount(foot.near());
 else if(!mission&&friends.near(mon))cuddle(friends.near(mon));
 else if(foot.near())mount(foot.near());
 else say('Acercate a alguien o a un vehículo');
}
act.onclick=()=>{act.blur();use()};
hop.onclick=()=>{hop.blur();if(!overview&&mission?.mode!=='arreo')foot.jump()};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(mission)exitMission();else closeTalk();return}
 if(e.repeat||overview||e.target.tagName==='SELECT')return;
 if(e.key.toLowerCase()==='e')use(true);
 if(e.key===' '&&!mon.driving&&mission?.mode!=='arreo')foot.jump();
});
function walk(dt){
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 foot.move(dt,joyX+down('d','arrowright')-down('a','arrowleft'),joyY+down('s','arrowdown')-down('w','arrowup'));
 const fence=!mon.jump&&!!foot.vault();
 if(hop.classList.contains('ready')!==fence){
  hop.classList.toggle('ready',fence);hop.lastElementChild.textContent=fence?'Cruzar':'Saltar';
 }
 const special=missionAction();
 const icon=mission?.mode==='arreo'?cowIcon:special==='Abrir'||special==='Cerrar'?gateIcon:carIcon;
 if(actionPath.getAttribute('d')!==icon)actionPath.setAttribute('d',icon);
 const person=!mission&&!special&&relatives.near(mon),pet=special==='Acariciar'||(!mission&&!special&&!person&&friends.near(mon)),target=mission?.mode==='arreo'?null:foot.near();
 if(person!==speaker)closeTalk();
 act.classList.toggle('talking',!!person);
 altRide.hidden=!((person||pet||special)&&target);
 if(!altRide.hidden)altRide.textContent=target===quad?'Subir al cuadra':'Subir al carro';
 act.classList.toggle('pet',!!pet);
 act.classList.toggle('ready',!!target||!!pet||!!person||!!special);
 const label=special?special:person?(speaker?'Cerrar':'Hablar'):pet?'Acariciar':target===quad?'Cuadra':target===truck?'Carro':'Interactuar';
 if(act.lastElementChild.textContent!==label)act.lastElementChild.textContent=label;
}
const toggle=document.querySelector('#overview');
function setView(active){
 closeTalk();overview=active;keys.clear();releaseStick();document.body.classList.toggle('mapOpen',active);
 toggle.textContent=active?'Volver':'Mapa';
 toggle.setAttribute('aria-pressed',String(active));
 document.querySelector('#car3d').style.visibility=active?'hidden':'visible';
 document.querySelector('.zoom').style.visibility=active?'hidden':'visible';
}
toggle.onclick=()=>{setView(!overview);toggle.blur()};
window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m'&&!e.repeat)setView(!overview)});
const markers=[[-1.5,-7],[-81,20],[3,-30],[62,-29],[111,-21],[-124,91],[89,9]];
function drawOverview(w,h){
 const scale=Math.min(w/4190,h/2450);
 const X=w/2-2610*scale,Y=h*.55-2290*scale;
 ctx.drawImage(map,X,Y,6144*scale,4608*scale);
 if(debug){ctx.save();ctx.translate(X,Y);ctx.scale(scale,scale);drawDebug(scale);ctx.restore()}
 ctx.textAlign='center';ctx.font='bold 13px system-ui';
 markers.forEach(([x,z],i)=>{
  const p=project(x*U,surfaceAt(x*U,z*U).height+35,z*U);
  const u=X+p.x*scale,v=Y+p.y*scale;
  const name=points[i][0],b=ctx.measureText(name).width/2+10;
  const a=Math.max(b+3,Math.min(w-b-3,u)),t=v+(w<700?[-35,62,-93,-38,56,12,124]:[-44,36,-87,-44,36,-62,-102])[i];
  ctx.strokeStyle='#fff5be';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(a,t);ctx.stroke();
  ctx.fillStyle='#ffde91';ctx.beginPath();ctx.arc(u,v,4,0,7);ctx.fill();
  ctx.fillStyle='#142c27ed';ctx.beginPath();ctx.roundRect(a-b,t-14,2*b,28,8);ctx.fill();
  ctx.fillStyle='#fff6d9';ctx.fillText(name,a,t+4);
 });
 const p=project(truck.x,truck.height,truck.z);
 const atv=project(quad.x,quad.height,quad.z);
 ctx.beginPath();ctx.arc(X+atv.x*scale,Y+atv.y*scale,5,0,7);ctx.fillStyle='#ffb53a';ctx.fill();ctx.stroke();
 if(!mon.driving){
  const q=project(mon.x,mon.height,mon.z);
  ctx.beginPath();ctx.arc(X+q.x*scale,Y+q.y*scale,9,0,7);ctx.fillStyle='#29c4db';ctx.fill();ctx.stroke();
 }
 ctx.beginPath();ctx.arc(X+p.x*scale,Y+p.y*scale,6,0,7);ctx.fillStyle='#ef5335';ctx.fill();ctx.stroke();
}
const skids=[];
function recordSlide(ride,time){
 if(!ride.locked||Math.hypot(ride.speed,ride.slide)<8)return;
 const points=ride.wheels.slice(2).map(w=>{
  const p=wheelPoint(ride,w.x,w.z);
  return project(p.x,w.height,p.z);
 });
 const prev=skids.at(-1);
 skids.push({time,points,join:prev&&time-prev.time<110&&Math.hypot(points[0].x-prev.points[0].x,points[0].y-prev.points[0].y)<16});
 if(skids.length>240)skids.shift();
}
function drawSkids(time){
 if(!skids.length)return;
 while(skids.length&&skids[0].time<time-4300)skids.shift();
 ctx.save();ctx.lineWidth=2.7;ctx.lineCap='round';ctx.strokeStyle='#39291f';
 for(let i=1;i<skids.length;i++){
  const cur=skids[i];
  if(!cur.join)continue;
  ctx.globalAlpha=.33*Math.min(1,(4300-time+cur.time)/2500);
  ctx.beginPath();
  cur.points.forEach((p,j)=>{const prev=skids[i-1].points[j];ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x,p.y)});
  ctx.stroke();
 }
 ctx.restore();
}
function reset(){
 skids.length=0;
 if(mission){exitMission();return}
 gates.reset();ranch.reset();
 const [name,x,z,angle]=points[place>=atvStart?0:place];
 car=truck;quadModel=null;
 Object.assign(quad,{x:-1.56*U,z:5.85*U,angle:.17,speed:0,body:null,wheels:null});
 advanceVehicle(quad,{hold:true},0);
 Object.assign(car,{x:x*U,z:z*U,angle,speed:0,body:null,wheels:null});
 keys.clear();parked=true;setView(false);
 advanceVehicle(car,{hold:true},0);
 focus=null;
 if(place===atvStart)car=quad;
 switchMode(!foot.exit(car));
 relatives.reset();friends.reset();favorite=null;love.innerHTML='';mon.stroke=0;
 const visit=friends.pets[place-atvStart-1];
 if(visit){
  mon.x=visit.x-.31*U;mon.z=visit.z+.89*U;mon.angle=2.81;
  mon.height=surfaceAt(mon.x,mon.z).height;
 }
 if(place===5)placeMon(-125.6,91.15,1.68);
 if(place===6)placeMon(87.7,9.88,2.075);
 const relative=relatives.people[place-familyStart];
 if(relative){
  mon.x=relative.x+.19*U;mon.z=relative.z+1.42*U;
  mon.angle=Math.atan2(relative.x-mon.x,relative.z-mon.z);
  mon.height=surfaceAt(mon.x,mon.z).height;
 }
 ui.title.textContent=name;
 ui.copy.textContent=place===6?'Pasá el portón y doblá a la izquierda para llegar a la Galera.':place===5?'Seguí la cuesta hasta la casa.':place===0?'Salí al camino o entrá en reversa a la cochera.':'Elegí otro lugar o seguí por el camino.';
}
const select=document.querySelector('#sites');
points.forEach(([name],i)=>select.add(new Option(name,i)));
select.add(new Option('Cuadraciclo',atvStart));
friends.pets.forEach((p,i)=>select.add(new Option(p.name,atvStart+1+i)));
relatives.people.forEach((p,i)=>select.add(new Option(p.name,familyStart+i)));
select.onchange=()=>{sound.cue('tap');place=Number(select.value);reset();select.blur()};
reset();
const intro=mainMenu();
function frame(now){
 const dt=Math.min(.045,(now-last)/1000);last=now;
 if(intro.active){intro.draw(dt);requestAnimationFrame(frame);return}
 if(!overview&&!sound.panel.open&&!result.open){
  tickQuest(dt);
  relatives.update(dt,mon,speaker);
  friends.update(dt,now,mon,car);
  mon.stroke=0;
  if(favorite&&favorite.happy>0&&!mon.driving&&!mon.jump&&!joyX&&!joyY&&!keys.size){
   const f=1-favorite.happy/1.25;
   mon.stroke=Math.min(1,f*5,(1-f)*5);
  }
  if(!mon.driving)walk(dt);
  else if(!mission?.count&&!mission?.done){
  act.classList.toggle('ready',Math.hypot(car.speed,car.slide||0)<=3);
  if(['gas','brake','arrowup','arrowdown','w','s'].some(key=>keys.has(key)))parked=false;
  const before=Math.hypot(car.speed,car.slide||0);
  update(dt);recordSlide(car,now);
  if(before-Math.hypot(car.speed,car.slide||0)>9)sound.impact(before);
  }
 }
 sound.tick(mon,car,overview||sound.panel.open||result.open);
 const ratio=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);
 if(overview){ctx.fillStyle='#234632';ctx.fillRect(0,0,w,h);drawOverview(w,h);requestAnimationFrame(frame);return}
 zoom+=(targetZoom-zoom)*(1-Math.exp(-dt*16));
 const actor=mon.driving?car:mon;
 const aim=project(actor.x,mon.driving?car.height+(car.quad?U*.79:0):surfaceAt(mon.x,mon.z).height+U*.86,actor.z);
 const base=mon.driving&&car===truck?Math.max(1.15,Math.min(2.6,Math.min(w/850,h/570))):Math.max(3,Math.min(4.9,Math.min(w/250,h/172)))*(mon.driving?.72:1);
 focus??={...aim,base};
 const f=1-Math.exp(-dt*10);
 for(const key of ['x','y'])focus[key]+=(aim[key]-focus[key])*f;
 focus.base+=(base-focus.base)*f;
 const scale=focus.base*zoom,center=focus;
 const offsetX=Math.min(0,Math.max(w-MAP.width*scale,w/2-center.x*scale));
 const offsetY=Math.min(0,Math.max(h-MAP.height*scale,h/2-center.y*scale));
 ctx.fillStyle='#234632';ctx.fillRect(0,0,w,h);
 ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);
 ctx.drawImage(map,0,0,MAP.width,MAP.height);
 drawDetail(ctx,offsetX,offsetY,scale,w,h);
 drawSkids(now);
 if(debug)drawDebug(scale);
 renderer.draw(truck,rigidPose(truck,truck),rigidPose(truck.body,truck),{width:w,height:h,scale,offsetX,offsetY});
 drawRanch(w,h,scale,offsetX,offsetY);
 const riding=mon.driving&&car===quad;
 if(riding||!quadModel)quadModel=quadMesh(quad,U,rigidPose(quad.body,quad),rigidPose(quad,quad));
 renderer.actor(quadModel.mesh,quad,quad.height);
 if(riding){
  const rider={ride:quadModel.ride,angle:quad.angle,stride:0,phase:0,land:0,air:0,time:now/1000};
  renderer.actor(monicaMesh(rider,U,surfaceAt),quad,quad.height);
 }
 for(const p of friends.pets){
  if(p.aboard){
   const v=p.aboard;
   renderer.actor(animalMesh(p,U,rigidPose(v.body,v)),v,v.height);
   continue;
  }
  const pos=project(p.x,p.height+.65*U,p.z);
  const x=offsetX+pos.x*scale,y=offsetY+pos.y*scale;
  if(x>-120&&x<w+120&&y>-150&&y<h+150)renderer.actor(animalMesh(p,U),p,p.height);
  if(favorite===p){
   if(now>=loveEnd||mon.driving){love.innerHTML='';favorite=null}
   else{
    love.style.left=Math.max(65,Math.min(w-65,x+(x<w/2?-59:59)))+'px';
    love.style.top=Math.max(116,y-39)+'px';
   }
  }
 }
 for(const person of relatives.people){
  const q=project(person.x,person.height+1.8*person.size*U,person.z);
  const x=offsetX+q.x*scale,y=offsetY+q.y*scale;
  if(x>-150&&x<w+150&&y>-500&&y<h+150)renderer.actor(monicaMesh(person,U,surfaceAt),person,person.height);
  if(person===speaker){
   const bw=bubble.offsetWidth,left=Math.max(12,Math.min(w-bw-12,x-bw/2));
   bubble.style.left=left+'px';
   bubble.style.top=Math.max(6,Math.min(h-bubble.offsetHeight-16,y-bubble.offsetHeight-18))+'px';
   bubble.style.setProperty('--tip',Math.max(17,Math.min(bw-35,x-left-8))+'px');
  }
 }
 if(!mon.driving)renderer.actor(monicaMesh(mon,U,surfaceAt),mon,surfaceAt(mon.x,mon.z).height);
 requestAnimationFrame(frame);
}
document.querySelector('#load').remove();
if(!renderer.available)ui.copy.textContent='Activá WebGL para ver el carro.';
requestAnimationFrame(frame);
