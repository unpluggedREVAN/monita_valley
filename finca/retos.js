const gates=makeGates(U,surfaceAt,solids),ranch=ranchRoutes(data,U,surfaceAt,(x,z)=>foot.clear(x,z));
const $id=id=>document.getElementById(id);
const quest=$id('quest'),task=$id('task'),way=$id('way'),countdown=$id('count'),result=$id('result');
const opts=document.createElement('div');opts.id='choices';$id('bubble').append(opts);
const markersCattle=ranch.cows.map(()=>{const el=document.createElement('span');el.hidden=true;$id('herdMarks').append(el);return el});

let mission=null,historyFarm={};
try{historyFarm=JSON.parse(localStorage.getItem('torito.misiones')||'{}')||{}}catch{}
function saveFarm(){try{localStorage.setItem('torito.misiones',JSON.stringify(historyFarm))}catch{}}
function offer(person){
 const role=person.role,story=stories[role];
 $id('line').textContent=story[historyFarm[role]?3:2];
 opts.replaceChildren();
 for(const label of role==='abuela'?['Carro','Cuadraciclo']:['Aceptar']){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>startMission(role,label==='Cuadraciclo');opts.append(b);
 }
}
function placeMon(x,z,angle){
 Object.assign(mon,{x:x*U,z:z*U,height:surfaceAt(x*U,z*U).height,angle,stride:0,phase:0,air:0,land:0,stroke:0,jump:null});
}
function placeRide(v,x,z,angle){
 Object.assign(v,{x:x*U,z:z*U,angle,body:null,wheels:null,speed:0});
 advanceVehicle(v,{hold:true},0);
}
function startMission(role,onQuad){
 if(mission)return;
 skids.length=0;
 const [mode,title]=stories[role];
 const snapshot=structuredClone({mon,truck,quad,pets:friends.pets,people:relatives.people});
 mission={mode,role,title,snapshot,selected:car,gates:gates.gates.map(({open,dir,t})=>({open,dir,t})),elapsed:0,index:0,zoom:targetZoom};
 historyFarm[role]=true;saveFarm();
 closeTalk();switchMode(false);favorite=null;love.innerHTML='';
 quest.hidden=false;$id('questName').textContent=title;
 document.body.classList.add('playing');
 gates.reset();friends.reset();focus=null;keys.clear();releaseStick();
 placeRide(truck,3.94,7.8,-.035);placeRide(quad,-1.56,5.85,.17);
 car=truck;sound.music(mode);
 if(mode==='carrera'){
  document.body.classList.add('race');
  gates.gates.forEach(g=>g.open=true);
  car=onQuad?quad:truck;
  placeRide(car,-130,91.7,1.68);
  const lucas=friends.pets[1];lucas.until=Infinity;
  mount(car);mission.count=3;mission.prev={x:car.x,z:car.z};
  task.textContent='Lucas va con vos · Preparados…';
  magnify((onQuad?.45:1)/targetZoom);zoom=targetZoom;
 }else if(mode==='buscar'){
  mission.spots=drawHides();
  placeMon(.32,4,.3);hideCat();
 }else{
  document.body.classList.add('herding');
  gates.gates[1].open=true;
  ranch.reset(true);placeMon(70,-13,1.1);
  magnify(.62/targetZoom);zoom=targetZoom;
 }
}
function exitMission(){
 if(!mission)return;
 const {snapshot,selected,gates:old,zoom:prior}=mission;
 mission=null;skids.length=0;
 if(result.open)result.close();
 Object.assign(truck,snapshot.truck,{other:quad});Object.assign(quad,snapshot.quad,{other:truck});
 Object.assign(mon,snapshot.mon);car=selected;quadModel=null;
 friends.pets.forEach((p,i)=>Object.assign(p,snapshot.pets[i]));
 relatives.people.forEach((p,i)=>Object.assign(p,snapshot.people[i]));
 gates.reset(old);favorite=null;love.innerHTML="";
 ranch.reset();switchMode(false);setView(false);
 document.body.classList.remove('playing','race','herding');
 markersCattle.forEach(el=>el.hidden=true);
 quest.hidden=way.hidden=countdown.hidden=true;
 focus=null;magnify(prior/targetZoom);zoom=targetZoom;sound.music('tarde');
}
$id('leave').onclick=exitMission;
result.querySelector('button').onclick=exitMission;
result.oncancel=e=>{e.preventDefault();exitMission()};
function win(copy){
 if(!mission||mission.done)return;
 mission.done=true;keys.clear();releaseStick();sound.cue('spark');
 result.querySelector('h2').textContent=mission.title;
 result.querySelector('p').textContent=copy;result.showModal();
}
function hideCat(){
 const [x,z,hint]=mission.spots[mission.index],p=friends.pets[0];
 Object.assign(p,{x:x*U,z:z*U,height:surfaceAt(x*U,z*U).height,angle:.65,aboard:null,until:0,fixed:true,speed:0,happy:0});
 mission.clue=null;mission.delay=0;task.textContent='Ronda '+(mission.index+1)+'/5 · '+hint;
}
function findCat(){
 const p=friends.pets[0];
 if(mission.delay||friends.near(mon)!==p)return;
 cuddle(p);p.until=0;mission.delay=1.55;task.textContent='¡Lo encontraste! · '+(mission.index+1)+'/5';
}
function gateAction(){
 return !mon.driving&&!mon.jump&&(!mission||mission.mode==='buscar')&&gates.near(mon);
}
function missionAction(){
 if(mission?.mode==='carrera')return 'Carrera';
 if(mission?.mode==='arreo')return ranch.nearby(mon)?'Arrear':'Acercate';
 if(mission?.mode==='buscar'&&friends.near(mon)===friends.pets[0])return 'Acariciar';
 const gate=gateAction();
 if(gate)return gate.open?'Cerrar':'Abrir';
 return '';
}
function specialUse(){
 const label=missionAction();
 if(!label)return false;
 if(label==='Arrear'){
  const cow=ranch.nearby(mon);
  cow.attention=14+cow.id*2;cow.called=true;cow.away=0;sound.cue('talk',.82);
 }else if(label==='Acercate')say('Acercate a una vaca');
 else if(label==='Acariciar')findCat();
 else if(label!=='Carrera'){
  const g=gateAction();gates.toggle(g,mon);sound.cue('door',.76);
 }
 return true;
}
function clockText(s){return Math.floor(Math.round(s*10)/600)+':'+(Math.round(s*10)%600/10).toFixed(1).padStart(4,'0')}
function tickQuest(dt){
 const q=mission;
 if(!gates.tick(dt,mon.driving?[truck,quad]:[truck,quad,mon]))say('Dejá espacio para el portón');
 ranch.tick(dt,mon,q?.mode==='arreo');
 if(!q||q.done)return;
 if(q.mode==='buscar'){
  if(!q.delay){
   const distance=ranch.distance(mon.driving?car:mon,friends.pets[0]);
   const clue=distance<2?(mon.driving?'Bajate para acariciarlo':'¡Aquí está!'):distance<9?'¡Caliente!':distance<24?'Tibio':'Frío';
   if(q.clue!==clue){
    q.clue=clue;task.textContent='Ronda '+(q.index+1)+'/5 · '+q.spots[q.index][2]+' · '+clue;
   }
  }
  if(q.delay>0&&(q.delay-=dt)<=0){
   if(++q.index===5)win('¡Cinco de cinco! Harry se ganó una buena siesta.');
   else hideCat();
  }
  return;
 }
 if(q.mode==='arreo'){
  const completed=ranch.cows.filter(p=>p.done).length;
  if(completed===3)return win('¡Las tres llegaron a la Galera nueva!');
  const near=ranch.nearby(mon);
  const cow=near&&!near.attention?near:ranch.cows.find(p=>!p.done&&!p.attention);
  const lead=ranch.nearest(mon),last=ranch.cows.filter(p=>!p.done).sort((a,b)=>a.at-b.at)[0];
  const back=lead.at-last.at>13;
  q.target=cow|| (back?last:ranch.sample(Math.min(ranch.length,Math.max(lead.at+7,last.at+11))));
  task.textContent=completed+'/3 en la Galera nueva · '+(cow?'Arreá la vaca '+(cow.id+1):back?'Volvé por la vaca '+(last.id+1):lead.best>6?'Volvé al trillo':'Guiá al grupo por el camino');
  return;
 }
 const path=ranch.race;
 q.target=path[q.index];
 if(q.count>0){
  const before=Math.ceil(q.count);q.count=Math.max(0,q.count-dt);
  countdown.hidden=false;countdown.textContent=q.count?Math.ceil(q.count):'¡Ya!';
  if(before!==Math.ceil(q.count))sound.cue('tap',q.count?1:1.45);
  return;
 }
 q.elapsed+=dt;countdown.hidden=q.elapsed>.65;
 const gate=q.index===0?gates.gates[0]:q.index===path.length-1?gates.gates[1]:null;
 let passed=ranch.distance(car,q.target)<5.4;
 if(gate){
  const {along,across}=gates.local(gate,car);
  passed=along>=0&&gates.local(gate,q.prev).along<0&&Math.abs(across)<gate.width/2;
 }
 q.prev={x:car.x,z:car.z};
 if(passed){
  if(++q.index===path.length){
   const key=car.quad?'bestQuad':'bestTruck';
   historyFarm[key]=Math.min(historyFarm[key]||Infinity,q.elapsed);saveFarm();
   return win('¡Lucas llegó feliz! Tiempo '+clockText(q.elapsed)+' · Mejor marca '+clockText(historyFarm[key]));
  }
  q.target=path[q.index];
 }
 task.textContent=clockText(q.elapsed)+' · '+(q.index===0?'Cruzá el Portón de abajo':q.index===path.length-1?'Cruzá el Portón abuela':'Tramo '+q.index+' de '+(path.length-1));
}
function drawRanch(w,h,scale,ox,oy){
 function screen(p,y){
  const q=project(p.x,y,p.z);
  return {x:ox+scale*q.x,y:oy+scale*q.y};
 }
 function visible(a,b){return a>-230&&a<w+230&&b>-240&&b<h+260}
 for(const g of gates.gates)for(const o of g.leaves){
  const {x,y}=screen(o,o.height);
  if(!visible(x,y))continue;
  if(o.cached!==g.t){o.mesh=gateMesh(o,U,surfaceAt);o.cached=g.t}
  renderer.actor(o.mesh,o,o.height);
 }
 for(const p of ranch.cows){
  const {x,y}=screen(p,p.height+1.71*U);
  const el=markersCattle[p.id];
  el.hidden=mission?.mode!=='arreo'||x<0||x>w||y<0||y>h;
  if(!el.hidden){
   el.style.left=x+'px';el.style.top=y+'px';el.classList.toggle('lost',!p.attention&&!p.done);
   el.textContent=(p.id+1)+' · '+(p.done?'✓':p.attention?Math.ceil(p.attention)+' s':'¡Arrear!');
  }
  if(visible(x,y))renderer.actor(cowMesh(p,U),p,p.height);
 }
 const aim=mission?.target;
 way.hidden=!aim||!!mission?.done;
 if(!way.hidden){
  const {x,y}=screen(aim,surfaceAt(aim.x,aim.z).height+U);
  const dx=x-w/2,dy=y-h/2;
  const dist=ranch.distance(mon.driving?car:mon,aim);
  const k=Math.min(1,w*.32/(Math.abs(dx)||1),h*.29/(Math.abs(dy)||1));
  way.style.left=(w/2+dx*k)+'px';way.style.top=(h/2+dy*k)+'px';
  way.querySelector('svg').style.transform='rotate('+Math.atan2(dx,-dy)+'rad)';
  way.querySelector('span').textContent=Math.round(dist)+' m';
  way.hidden=dist<3;
 }
}
