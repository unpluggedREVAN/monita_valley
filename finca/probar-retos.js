import {gunzipSync} from 'node:zlib';
import {makeGates} from './portones.js';
import {makeFarm,U} from './terreno.js';
import {onFoot} from './caminar.js';
import {ranchRoutes,hidingPlaces,drawHides} from './rutas.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'utf8').replaceAll('\r','');
const data=JSON.parse(read('finca/campo.json'));
const {MAP,solids,surfaceAt}=makeFarm(data);
const code=read('world.js').split('// Separating axis')[1].split('\n').slice(1).join('\n')+read('vehicle.js').replace(/^import .*;$/gm,'');
const {contact,advanceVehicle,wheelPoint}=Function('solids','MAP','surfaceAt',code.replaceAll('export ','')+';return {contact,advanceVehicle,wheelPoint}')(solids,MAP,surfaceAt);
const gate=makeGates(U,surfaceAt,solids),r=ranchRoutes(data,U,surfaceAt,(x,z)=>walker.clear(x,z));
const vehicles=[{x:3.94*U,z:7.8*U,angle:-.035,w:11,l:29.5},{x:-1.56*U,z:5.85*U,angle:.17,w:7.35,l:12.35}];
const walker=onFoot(vehicles[0],solids,MAP,U,surfaceAt,wheelPoint,vehicles);
for(const g of gate.gates){
 const angle=Math.atan2(g.dx,g.dz);
 assert(contact(g.x,g.z,angle));
 assert(!walker.clear(g.x,g.z));
 gate.toggle(g,{x:g.x-U,z:g.z});
 for(let i=0;i<85;i++)gate.tick(1/60,vehicles);
 assert(!contact(g.x,g.z,angle));
 assert(walker.clear(g.x,g.z));
}
const depth=gunzipSync(readFileSync('finca/profundidad.gz'));
const {project}=makeFarm(data);
function hidden(x,z){
 const y=surfaceAt(x*U,z*U).height+.38*U;
 const p=project(x*U,y,z*U);
 const pixel=Math.floor(p.x*2/3)+4096*Math.floor(p.y*2/3);
 return (depth.readUInt16LE(pixel*2)-32768)*U/64>(x+z)*U+1.28*y+.3;
}
for(const [x,z] of hidingPlaces)if(hidden(x,z))assert.fail('Escondite oculto '+[x,z]);
for(const [x,z] of hidingPlaces)if(!walker.clear(x*U,z*U))assert.fail('Escondite bloqueado '+[x,z]);
for(let i=0;i<15;i++)assert.equal(new Set(drawHides()).size,5);
for(let i=0;i<r.length;i+=.2){
 const pos=r.sample(i);
 if(!walker.clear(pos.x,pos.z))assert.fail('Paso bloqueado '+i);
}
r.reset(true);
r.cows[0].attention=.2;
r.cows[1].attention=10;
r.cows[2].attention=10;
for(let i=0;i<120;i++)r.tick(1/30,r.sample(13),true);
assert(r.cows[1].at>r.cows[0].at&&r.cows[2].at>r.cows[0].at);
assert(Math.abs(r.cows[0].lane)>1.3);
r.reset(true);
const player=r.sample(4);
for(let i=0;i<6000;i++){
 const p=r.nearby(player);
 if(p&&p.attention<.1)p.attention=14+2*p.id;
 const slow=r.cows.find(a=>!a.attention&&!a.done);
 Object.assign(player,r.sample(slow?slow.at:Math.min(r.length,Math.min(...r.cows.filter(p=>!p.done).map(p=>p.at))+10)));
 r.tick(1/30,player,true);
}
assert(r.cows.every(p=>p.done),JSON.stringify(r.cows));
console.log('Arreo',r.length,'m. Tres vacas entregadas');
for(const quad of [true,false]){
 const v={quad,x:-130*U,z:91.7*U,angle:1.68,speed:0,w:quad?7.35:11,l:quad?12.35:29.5};
 let n=0;
 for(let i=0;i<12000&&n<r.race.length;i++){
  const p=r.race[n],dx=p.x-v.x,dz=p.z-v.z;
  const delta=Math.atan2(dx,dz)-v.angle,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(Math.hypot(dx,dz)<3.5*U&&n>0&&n<r.race.length-1){n++;continue}
  const steering=n===0?1.68-v.angle:n===r.race.length-1?2.19-v.angle:angle;
  const a=advanceVehicle(v,{gas:v.speed<62,left:steering>.025,right:steering<-.025},1/60);
  if(a.obstacle)throw Error('Bloqueo '+a.obstacle+' '+n+' '+v.x/U+' '+v.z/U);
  if((n===0||n===r.race.length-1)&&gate.local(n===0?gate.gates[0]:gate.gates[1],v).along>=0)n++;
 }
 assert.equal(n,r.race.length);
 console.log(quad?'Cuadra':'L200','cruzó ambos portones');
}
