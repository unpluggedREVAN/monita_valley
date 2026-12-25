import { MAP, roadX, surfaceAt, project } from './terrain.js';
import { trees, fences, solids } from './world.js';
import { CarRenderer } from './car3d.js';
import { wheelPoint, advanceVehicle } from './vehicle.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const renderer = new CarRenderer(document.querySelector('#car3d'));
const occlusionCanvas=document.querySelector('#occlusion'),occlusionCtx=occlusionCanvas.getContext('2d');
const map = new Image();
map.src = './assets/map.svg';
const vista=new Image();vista.src='./assets/vista.svg';
const foreground=new Image();foreground.src='./assets/occlusion.svg';
const ui = {
  speed: document.querySelector('#speed'), surface: document.querySelector('#surface'),
  slope: document.querySelector('#slope'), progress: document.querySelector('#progress'),
  title: document.querySelector('#mission-title'), copy: document.querySelector('#mission-copy'),
  debug: document.querySelector('#debug')
};
const keys = new Set();
let zoom=1,targetZoom=1;
function magnify(factor){
  targetZoom=Math.max(.45,Math.min(3.2,targetZoom*factor));
  document.querySelector('#magnification').textContent=Math.round(targetZoom*100)+'%';
}
window.addEventListener('wheel',e=>{
  e.preventDefault();magnify(Math.exp(-Math.max(-200,Math.min(200,e.deltaY))*.0018));
},{passive:false});
document.querySelector('#closer').onclick=()=>magnify(1.2);
document.querySelector('#farther').onclick=()=>magnify(1/1.2);
document.querySelector('#magnification').onclick=()=>magnify(1/targetZoom);
const touches=new Map();
const spread=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)};
canvas.onpointermove=e=>{
  if(!touches.has(e.pointerId))return;
  const old=touches.size===2?spread():0;
  touches.set(e.pointerId,e);
  if(old>4)magnify(spread()/old);
};
canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
let debug = false, won = false;
const car = { x: roadX(-900), z: -900, angle: 0, speed: 0, pitch: 0, roll: 0, height: surfaceAt(roadX(-900),-900).height };
let last = performance.now();

function reset() { car.body=null;car.wheels=null; car.x=roadX(-900);car.z=-900;car.angle=0;car.speed=0;car.pitch=0;car.roll=0;car.height=surfaceAt(car.x,car.z).height;won=false;ui.title.textContent='Cruza el puente y sube la ladera';ui.copy.textContent='El paisaje es prerenderizado. El carro 3D siente el relieve invisible: mantén el acelerador en las cuestas.'; }
window.addEventListener('keydown', e => {
  const k=e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(k==='+'||k==='=')magnify(1.15);
  else if(k==='-')magnify(1/1.15);
  else if (k==='r') reset(); else keys.add(k);
});
window.addEventListener('keyup', e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('[data-key]').forEach(b=>{
  const key=b.dataset.key;
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key);b.classList.add('active')});
  for(const evt of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(evt,()=>{keys.delete(key);b.classList.remove('active')});
});
ui.debug.addEventListener('click',()=>{debug=!debug;ui.debug.setAttribute('aria-pressed',String(debug));ui.debug.textContent=debug?'Ocultar física':'Ver física'});

const normalize=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rigidPose({pitch,roll,lift=0}=car,vehicle=car){
  const forward=normalize([Math.sin(vehicle.angle),pitch,Math.cos(vehicle.angle)]);
  const approximateRight=normalize([Math.cos(vehicle.angle),roll,-Math.sin(vehicle.angle)]);
  const up=normalize(cross(forward,approximateRight));
  const right=normalize(cross(up,forward));
  return { height:vehicle.height+lift,right,up,forward };
}
function update(dt) {
  const gas=keys.has('w')||keys.has('arrowup')||keys.has('gas');
  const brake=keys.has('s')||keys.has('arrowdown')||keys.has('brake');
  const left=Number(keys.has('a')||keys.has('arrowleft')||keys.has('left'));
  const right=Number(keys.has('d')||keys.has('arrowright')||keys.has('right'));
  const state=advanceVehicle(car,{gas,brake,left,right,hold:keys.has(' ')},dt);
  if(car.z>900&&!won){won=true;ui.title.textContent='¡Llegaste al mirador!';ui.copy.textContent='Cruzaste el puente y subiste la ladera: la imagen, las colisiones y la gravedad comparten el mismo relieve.';}
  ui.speed.textContent=String(Math.round(Math.abs(car.speed))).padStart(2,'0');
  ui.surface.textContent=state.obstacle|| ({bridge:'PUENTE',road:'CAMINO',dirt:'TIERRA',river:'RÍO',void:'LADERA',grass:'POTRERO'}[state.surface]);
  ui.slope.textContent=`Pendiente ${Math.round(Math.atan(state.slope)*180/Math.PI)}°`;
  ui.progress.style.width=`${Math.max(0,Math.min(100,(car.z+900)/1800*100))}%`;
}

function drawShadow(){
  for(const x of [-9,9])for(const z of [-17,17]){
    const p=wheelPoint(car,x,z),q=project(p.x,surfaceAt(p.x,p.z).height,p.z);
    const g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,6);
    g.addColorStop(0,'#100e0bc9');g.addColorStop(1,'#100e0b00');
    ctx.fillStyle=g;ctx.fillRect(q.x-6,q.y-6,12,12);
  }
}

function drawDebug(){
  ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#fdcf75aa';
  const minX=Math.floor((car.x-360)/40)*40,maxX=car.x+360,minZ=Math.floor((car.z-360)/40)*40,maxZ=car.z+360;
  for(let z=minZ;z<=maxZ;z+=40){ctx.beginPath();for(let x=minX;x<=maxX;x+=20){const s=surfaceAt(x,z),q=project(x,s.height+1,z);x===minX?ctx.moveTo(q.x,q.y):ctx.lineTo(q.x,q.y)}ctx.stroke()}
  for(let x=minX;x<=maxX;x+=40){ctx.beginPath();for(let z=minZ;z<=maxZ;z+=20){const s=surfaceAt(x,z),q=project(x,s.height+1,z);z===minZ?ctx.moveTo(q.x,q.y):ctx.lineTo(q.x,q.y)}ctx.stroke()}
  for(const o of [...solids,{...car,c:Math.cos(car.angle),s:Math.sin(car.angle),w:11,l:29.5}]){
    if(Math.hypot(o.x-car.x,o.z-car.z)>500)continue;
    ctx.beginPath();
    for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const a=o.x+x*o.w*o.c+z*o.l*o.s,b=o.z-x*o.w*o.s+z*o.l*o.c;
      const q=project(a,surfaceAt(a,b).height,b);ctx.lineTo(q.x,q.y);
    }
    ctx.closePath();ctx.strokeStyle=o.kind?'#ff8d71':'#00ffff';ctx.stroke();
  }
  for(const lx of [-9,9])for(const lz of [-17,17]){const w=wheelPoint(car,lx,lz),h=surfaceAt(w.x,w.z).height,q=project(w.x,h+2,w.z);ctx.fillStyle='#ffb34e';ctx.beginPath();ctx.arc(q.x,q.y,3,0,Math.PI*2);ctx.fill()}
  ctx.restore();
}

function drawOcclusion(w,h,ratio,scale,offsetX,offsetY){
  if(occlusionCanvas.width!==Math.round(w*ratio)||occlusionCanvas.height!==Math.round(h*ratio)){occlusionCanvas.width=Math.round(w*ratio);occlusionCanvas.height=Math.round(h*ratio)}
  occlusionCtx.setTransform(ratio,0,0,ratio,0,0);occlusionCtx.clearRect(0,0,w,h);
  if(!foreground.complete||!foreground.naturalWidth)return;
  const carScreen=project(car.x,car.height+16,car.z);
  occlusionCtx.translate(offsetX,offsetY);occlusionCtx.scale(scale,scale);
  for(const t of trees){
    if(t.x+t.z<car.x+car.z+5)continue;
    const crown=project(t.x,surfaceAt(t.x,t.z).height+t.height*.69,t.z);
    if(Math.abs(crown.x-carScreen.x)>t.canopy+38||Math.abs(crown.y-carScreen.y)>t.canopy*.7+44)continue;
    occlusionCtx.save();occlusionCtx.beginPath();occlusionCtx.ellipse(crown.x,crown.y,t.canopy*1.17,t.canopy*.84,0,0,Math.PI*2);occlusionCtx.clip();occlusionCtx.drawImage(foreground,0,0,MAP.width,MAP.height);occlusionCtx.restore();
  }
}

function frame(now){
  const dt=Math.min(.045,(now-last)/1000);last=now;update(dt);
  const ratio=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  const center=project(car.x,car.height,car.z);
  zoom+=(targetZoom-zoom)*(1-Math.exp(-dt*16));
  const scale=Math.max(1.9,Math.min(4.2,Math.min(w/470,h/300)))*zoom;
  const offsetX=w/2-center.x*scale,offsetY=h/2-center.y*scale;
  if(vista.complete&&vista.naturalWidth){
    const far=Math.max(w/2600,h/1540,.45+scale*.15);
    ctx.drawImage(vista,w/2-(1700+(center.x-1700)*.22)*far,h/2-(855+(center.y-1100)*.22)*far,3400*far,2200*far);
  }
  ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);
  if(map.complete&&map.naturalWidth)ctx.drawImage(map,0,0,MAP.width,MAP.height);
  drawShadow();if(debug)drawDebug();
  renderer.draw(car,rigidPose(),rigidPose(car.body),{width:w,height:h,scale,offsetX,offsetY});
  drawOcclusion(w,h,ratio,scale,offsetX,offsetY);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
