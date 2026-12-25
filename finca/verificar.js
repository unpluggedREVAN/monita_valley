import {family} from './familia.js';
import {companions} from './mascotas.js';
import {animalMesh} from './animal.js';
import {quadMesh} from './cuadra.js';
import {onFoot} from './caminar.js';
import {monicaMesh} from './monica.js';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {makeFarm,U} from './terreno.js';
const read=p=>readFileSync(p,'utf8').replaceAll('\r','');
const data=JSON.parse(read('finca/campo.json'));
const {MAP,solids,surfaceAt}=makeFarm(data);
const physics=read('world.js').split('// Separating axis')[1].split('\n').slice(1).join('\n')+read('vehicle.js').replace(/^import .*;$/gm,'');
const {contact,advanceVehicle,wheelPoint}=Function('solids','MAP','surfaceAt',physics.replaceAll('export ','')+';return {contact,advanceVehicle,wheelPoint}')(solids,MAP,surfaceAt);
const places=JSON.parse(JSON.stringify(Function('return '+read('finca/recorrido.js').split('const points=')[1].split(';')[0])()));
for(const [name,x,z,angle] of places){
 const v={x:x*U,z:z*U,speed:0,angle};
 if(contact(v.x,v.z,angle))throw Error(name+' con obstáculo');
 for(let i=0;i<55;i++)advanceVehicle(v,{gas:true},1/60);
 if(!Number.isFinite(v.height)||v.speed<10)throw Error(name+' sin salida')
 console.log(name,v.speed.toFixed(2))
}
const trunks=solids.filter(o=>o.kind==='ÁRBOL');
for(const [route,width] of data.routes.slice(0,4)){
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[X,Z]=route[i],angle=Math.atan2(X-x,Z-z);
  const dx=X-x,dz=Z-z;
  for(const trunk of trunks){
   const a=trunk.x/U-x,b=trunk.z/U-z;
   const k=Math.min(1,Math.max(0,(a*dx+b*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(a-k*dx,b-k*dz)<width+Math.hypot(trunk.w,trunk.l)/U)
    throw Error('Tronco en el camino cerca de '+[x,z]);
  }
  for(let j=0;j<40;j++){
   const a=x+(X-x)*j/40,b=z+(Z-z)*j/40;
   const hit=contact(a*U,b*U,angle);
   if(hit&&i===route.length-1&&hit.kind==='CASA'&&Math.hypot(a-X,b-Z)<8)break;
   if(hit){console.log('Contacto',hit.kind,a,b);process.exitCode=1;break}
  }
 }
}
function follow(label,route){
 const [x,z]=route[0];
 const v={x:x*U,z:z*U,speed:0,angle:Math.atan2(route[1][0]-x,route[1][1]-z)};
 let j=1;
 for(let i=0;i<12000;i++){
  const [a,b]=route[j],dx=a-v.x/U,dz=b-v.z/U;
  if(Math.hypot(dx,dz)<(j===route.length-1?2.2:3.8)){
   if(++j===route.length){console.log(label,'OK');return}
   continue;
  }
  const delta=Math.atan2(dx,dz)-v.angle,error=Math.atan2(Math.sin(delta),Math.cos(delta));
  const state=advanceVehicle(v,{gas:v.speed<34,left:error>.02,right:error<-.02},1/60);
  if(state.obstacle)throw Error(label+' '+state.obstacle+' '+[v.x/U,v.z/U,j]);
 }
 throw Error(label+' detenido '+[v.x/U,v.z/U,j])
}
const main=data.routes[0][0];
follow('Desde abajo hasta el ordeño',[[-130,91.7],...main.filter(([x])=>x>=-124&&x<=94),[95,2],...data.routes[3][0].slice(1,-1)]);
follow('Entrada de la abuela',[[81,12.28],[89,9],[94,5],[97,2],[102,-7],[104,-11]]);
const parked={x:3.94*U,z:7.8*U,angle:-.035,speed:0};
for(let i=0;i<180&&parked.z/U>-3.1;i++){
 const state=advanceVehicle(parked,{brake:true},1/60);
 if(state.obstacle)throw Error('Cochera bloqueada '+state.obstacle)
}
if(parked.z/U>-3)throw Error('No entró en la cochera');
console.log('Reversa a la cochera OK');
const sample=(x,z)=>surfaceAt(x*U,z*U);
if(sample(-75,20).type!=='dirt'||sample(-10,-10).type!=='grass')throw Error('Superficie incorrecta');
for(const [x,z,type] of [[3,9,'dirt'],[-7,9,'dirt'],[-2,9,'grass'],[7,8,'grass']]){
 if(sample(x,z).type!==type)throw Error('Desgaste de entrada incorrecto en '+[x,z]);
}
for(const t of trunks){
 const x=t.x/U,z=t.z/U;
 if((x>-35&&x<-13&&z>-28&&z<7)||(x>23&&x<45&&z>-24&&z<4))throw Error('Árbol en claro de potrero');
}
const rise=(sample(20,5).height-sample(20,14).height)/U;
if(rise<4||rise>6)throw Error('Talud fuera del perfil');
console.log('Galerón y trillo OK, desnivel del talud en 9 m',rise.toFixed(2));
const depth=gunzipSync(readFileSync('finca/profundidad.gz'));
const {project}=makeFarm(data);
function hidden(x,z){
 const y=sample(x,z).height+1.75*U;
 const p=project(x*U,y,z*U);
 const pixel=Math.floor(p.x*2/3)+4096*Math.floor(p.y*2/3);
 return (depth.readUInt16LE(pixel*2)-32768)*U/64>(x+z)*U+1.28*y+.3;
}
for(const [name,x,z] of places)if(hidden(x,z))throw Error(name+' oculto al aparecer');
if(hidden(3.94,7.8)||!hidden(3.94,-3.1))throw Error('Oclusión de cochera incorrecta');
console.log('Oclusión del techo OK');
for(const [name,x,z,angle] of places){
 const car={x:x*U,z:z*U,angle,speed:0};
 const foot=onFoot(car,solids,MAP,U,surfaceAt,wheelPoint);
 if(!foot.exit()||!foot.near())throw Error(name+' sin acceso a la L200');
 car.speed=15;
 if(foot.exit())throw Error('Bajó en movimiento');
}
const player=onFoot({x:3.94*U,z:7.8*U,angle:-.035,speed:0},solids,MAP,U,surfaceAt,wheelPoint);
player.exit();
const m=player.m;
for(let i=0;i<180&&!player.vault();i++)player.move(1/60,0,1);
const before=m.z;
for(const direction of [1,-1]){
 player.jump();
 if(!m.jump?.vault)throw Error('No detectó la cerca');
 const start=m.z;
 for(let i=0;i<60;i++){
  player.move(1/60,0,0);
  if(i%8===0&&!monicaMesh(m,U,surfaceAt).every(Number.isFinite))throw Error('Pose inválida');
 }
 if((m.z-start)*direction<U||m.jump||!player.clear(m.x,m.z)||Math.abs(m.height-surfaceAt(m.x,m.z).height)>.001)throw Error('Aterrizaje incorrecto');
}
if(m.z>before+U)throw Error('No volvió al patio');
console.log('Mónica · siete accesos, bloqueo en marcha, salto y regreso OK');
let samples=0;
for(const grade of [-1.2,-.8,-.45,0,.45,.8,1.2]){
 for(let i=0;i<36;i++){
  const m={stride:1,phase:i*Math.PI/18,time:i/60,angle:.32,air:0,land:0,x:0,z:0,height:0,
   inspect(a,b,c){
    for(const [p,q] of [[a,b],[b,c]]){
     const length=Math.hypot(...p.map((v,j)=>v-q[j]));
     if(Math.abs(length-.38)>1e-6)throw Error('Longitud de pierna '+length);
    }
    samples++;
   }};
  monicaMesh(m,U,(x,z)=>({height:grade*z}));
 }
}
console.log('Piernas de longitud constante en '+samples+' muestras');
const pickup={w:11,l:29.5,x:3.94*U,z:7.8*U,angle:-.035,speed:0};
const quad={quad:true,w:7.35,l:12.35,x:-1.56*U,z:5.85*U,angle:.17,speed:0,other:pickup};
pickup.other=quad;
if(contact(quad.x,quad.z,quad.angle,quad)||contact(pickup.x,pickup.z,pickup.angle,pickup))throw Error('Vehículos bloqueados');
if(!contact(quad.x,quad.z,0,pickup)||!contact(pickup.x,pickup.z,0,quad))throw Error('Colisión entre vehículos');
const rider=onFoot(pickup,solids,MAP,U,surfaceAt,wheelPoint,[pickup,quad]);
for(const v of [quad,pickup])if(!rider.exit(v)||rider.near()!==v)throw Error('Selección incorrecta');
const flat=Function('solids','MAP','surfaceAt',physics.replaceAll('export ','')+';return advanceVehicle')([],MAP,()=>({height:0,type:'road'}));
const speeds=[];
for(const quad of [false,true]){
 const v={x:0,z:0,angle:0,speed:0,quad};
 for(let i=0;i<240;i++)flat(v,{gas:true},1/60);
 speeds.push(v.speed);
 if(!quad)continue;
 flat(v,{left:true},1/60);
 const pose={right:[1,0,0],up:[0,1,0],forward:[0,0,1],height:0};
 const {mesh,ride}=quadMesh(v,U,pose,pose);
 const driver=monicaMesh({ride,angle:0,time:0,stride:0,phase:0,air:0,land:0},U,surfaceAt);
 if(!mesh.every(Number.isFinite)||!driver.every(Number.isFinite)||ride.turn===0)throw Error('Cuadra inválido');
}
if(speeds[1]<=speeds[0]||speeds[1]>speeds[0]*1.2)throw Error('Velocidades incorrectas');
console.log('Cuadra y L200 OK. Diferencia de velocidad',Math.round(100*(speeds[1]/speeds[0]-1))+'%');
const animals=companions(U,surfaceAt,rider.clear);
const [harry,lucas]=animals.pets;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)/U;
for(const p of animals.pets){
 const m={x:p.x-.31*U,z:p.z+.89*U,angle:0};
 if(!rider.clear(m.x,m.z)||animals.near(m)!==p)throw Error('Acceso a '+p.name);
 const start={...p};
 animals.pet(p,m,0);
 for(let i=1;i<=240;i++){
  if(i>90)m.x-=U/60;
  animals.update(1/60,i*1000/60,m);
 }
 if(dist(p,start)<.85||dist(p,m)>1.9||!animalMesh(p,U).every(Number.isFinite))throw Error('Seguimiento de '+p.name);
 animals.update(.01,59999,m);
 if(!p.until)throw Error('Minuto incompleto');
 animals.update(.01,60000,m);
 if(p.until)throw Error('No se independiza');
 for(let i=1;i<=160;i++)animals.update(1/60,60000+i*1000/60,m);
 if(dist(m,p)<1.7)throw Error('No volvió a pasear '+p.name);
 animals.reset();
}
const visitor={...harry};
animals.pet(harry,visitor,100);
animals.pet(lucas,{...lucas},200);
animals.pet(harry,visitor,40000);
animals.update(.016,60200,visitor);
if(lucas.until||harry.until!==100000)throw Error('Relojes de mascotas incorrectos');
if(read('dist/finca.html').includes('function drawShadow('))throw Error('Quedó la capa de sombra sin profundidad');
console.log('Harry y Lucas · seguimiento, regreso, renovación y duración independientes OK');
for(const v of [pickup,quad]){
 for(const mask of [0,1,2,3]){
  animals.reset();
  for(const [slot,p] of animals.pets.entries()){
   if(mask&(1<<slot))animals.pet(p,{...p},slot*30000);
  }
  animals.board(v,35000);
  const pose={right:[1,0,0],up:[0,.8,-.6],forward:[0,.6,.8],height:0};
  v.height=0;
  animals.update(.016,70000,{driving:true},v);
  const seats=[];
  for(const [slot,p] of animals.pets.entries()){
   const expected=!!(mask&(1<<slot));
   if((p.aboard===v)!==expected||p.slot!==(expected?slot:null))throw Error('Pasajero incorrecto');
   if(!expected)continue;
   const mesh=animalMesh(p,U,pose);
   if(!mesh.every(Number.isFinite))throw Error('Postura inválida');
   const xs=mesh.filter((_,i)=>i%6===0);
   seats.push([Math.min(...xs),Math.max(...xs)]);
  }
  if(seats.length===2&&seats[0][1]>=seats[1][0])throw Error('Pasajeros superpuestos');
  const who=onFoot(pickup,solids,MAP,U,surfaceAt,wheelPoint,[pickup,quad]);
  let spots;
  if(!who.exit(v,pos=>!!(spots=animals.landing(v,pos))))throw Error('Sin sitio para bajar');
  animals.unload(spots,who.m,70000);
  for(const p of animals.pets){
   if(p.aboard||p.slot!==null||!who.clear(p.x,p.z))throw Error('No bajó bien');
  }
  if(harry.until||lucas.until!==(mask&2?90000:0))throw Error('Plazos independientes incorrectos');
 }
}
animals.reset();
animals.pet(harry,{...harry},0);
animals.board(quad,60000);
if(harry.aboard)throw Error('Subió con el tiempo vencido');
console.log('Dos vehículos · 8 combinaciones de pasajeros y plazos OK');
const relatives=family(U,surfaceAt,rider.clear);
for(const person of relatives.people){
 const m={x:person.x+.19*U,z:person.z+1.42*U};
 if(!rider.clear(m.x,m.z)||relatives.near(m)!==person||relatives.near({...m,driving:true}))throw Error('Interacción '+person.name);
 const start=[person.x,person.z];
 relatives.update(.03,m,person);
 if(person.x!==start[0]||person.z!==start[1])throw Error('Se aleja hablando');
 let prev=person.route.at(-1);
 for(const next of person.route){
  for(let i=0;i<=25;i++){
   const x=prev[0]+(next[0]-prev[0])*i/25,z=prev[1]+(next[1]-prev[1])*i/25;
   if(!rider.clear(x*U,z*U)||hidden(x,z)){console.log(person.name,'revisar',x,z,hidden(x,z));process.exitCode=1;break}
  }
  prev=next;
 }
 if(!monicaMesh(person,U,surfaceAt).every(Number.isFinite))throw Error('Modelo '+person.role);
}
relatives.reset();
for(let i=0;i<300;i++)relatives.update(.025,{x:0,z:80*U},null);
for(const p of relatives.people)if(!p.phase)throw Error('No camina '+p.role);
console.log('Movimientos y contacto a pie de los familiares OK');
