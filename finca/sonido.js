// Only recorded clips are played. Timing in seconds in the Foley recording.
function farmAudio(files){
 const panel=document.querySelector('#mix'),open=document.querySelector('#sound'),mute=document.querySelector('#mute');
 const channels={master:'General',music:'Música',nature:'Ambiente',drive:'Motores',effects:'Efectos'};
 const defaults={master:78,music:48,nature:44,drive:55,effects:76,muted:false};
 const prefs={...defaults},key='torito.mix.1';
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  for(const k in channels)if(Number.isFinite(saved[k]))prefs[k]=Math.min(100,Math.max(0,saved[k]));
  prefs.muted=saved.muted===true;
 }catch{}
 const gains={},clips={},controls={};
 let ac,loading,engine=null,moving=false,lastStep=0,lastHit=-1,wasJump=false;
 const cues={
  gravel:[.001,.39,1.35],grass:[2.28,.44,5.5],jump:[3.63,.255,2.6],land:[3.89,.38,.69],
  lucas:[7.975,.95,.53],door:[11.985,.42,.98],impact:[11.985,.44,.87],
  tap:[13.965,.18,.45],talk:[14.975,.22,.62],spark:[15.78,.91,3.1]
 };
 function refresh(){
  for(const k in channels){
   const input=controls[k];input.value=prefs[k];input.nextElementSibling.textContent=prefs[k]+'%';
   if(ac)gains[k].gain.setTargetAtTime(k==='master'&&prefs.muted?0:prefs[k]/100,ac.currentTime,.025);
  }
  open.classList.toggle('silent',prefs.muted||!prefs.master);
  mute.textContent=prefs.muted?'Activar sonido':'Silenciar todo';
  mute.setAttribute('aria-pressed',String(prefs.muted));
  try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
 }
 for(const k in channels){
  const label=document.createElement('label');
  label.innerHTML='<span>'+channels[k]+'</span><input id="vol-'+k+'" type="range" min="0" max="100" aria-label="'+channels[k]+'"><output></output>';
  panel.querySelector('section').append(label);
  const input=controls[k]=label.querySelector('input');
  input.oninput=()=>{prefs[k]=+input.value;if(k==='master'&&prefs.master)prefs.muted=false;refresh()};
  input.onchange=()=>{if(k==='effects')cue('spark')};
 }
 function source(file,group,vol,rate=1,loop=false){
  const src=ac.createBufferSource(),gain=ac.createGain();
  src.buffer=clips[file];src.loop=loop;src.playbackRate.value=rate;
  gain.gain.value=vol;src.connect(gain);gain.connect(gains[group]);
  src.onended=()=>{src.disconnect();gain.disconnect()};
  return {src,gain:gain.gain};
 }
 let song='tarde',current;
 function music(name){
  song=name;
  if(!ac||!clips[name]||current?.name===name)return;
  const t=ac.currentTime;
  if(current){current.gain.setTargetAtTime(0,t,.28);current.src.stop(t+1.6)}
  current={...source(name,'music',0,1,true),name};
  current.gain.setTargetAtTime(1,t,.32);current.src.start();
 }
 function start(){
  if(!ac){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return;
   ac=new Audio({sampleRate:32000});
   for(const k in channels){
    const g=gains[k]=ac.createGain();g.gain.value=0;
    g.connect(k==='master'?ac.destination:gains.master);
   }
   refresh();
   loading=Promise.all(Object.entries(files).map(async ([file,asset])=>{
    const bytes=await readAsset(asset);
    clips[file]=await ac.decodeAudioData(bytes);
    if(file===song)music(song);
    if(file==='aire')source(file,'nature',1,1,true).src.start();
   })).catch(()=>{panel.querySelector('small').textContent='Este navegador no pudo abrir todos los audios.'});
  }
  if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});
 }
 for(const event of ['pointerdown','pointerup','keydown','click'])window.addEventListener(event,start,true);
 document.addEventListener('visibilitychange',()=>{if(ac){if(document.hidden)ac.suspend();else start()}});
 function cue(id,rate=1,level=1){
  if(!ac||prefs.muted||!prefs.effects)return;
  const file=id==='gato'?'gato':'efectos';
  if(!clips[file]){
   const when=performance.now();
   loading?.then(()=>{if(clips[file]&&performance.now()-when<550)cue(id,rate,level)});
   return;
  }
  const [offset,duration,volume]=id==='gato'?[0,clips.gato.duration,.73]:cues[id];
  const {src,gain}=source(file,'effects',volume*level,rate),t=ac.currentTime;
  gain.setValueAtTime(0,t);gain.linearRampToValueAtTime(volume*level,t+.004);
  gain.setValueAtTime(volume*level,t+duration/rate-.028);gain.linearRampToValueAtTime(0,t+duration/rate);
  src.start(t,offset,duration);
 }
 function tick(m,v,paused){
  if(!ac)return;
  const t=ac.currentTime,kind=m.driving&&!paused?(v.quad?'cuadra':'motor'):null;
  if(engine&&engine.kind!==kind){
   engine.gain.setTargetAtTime(0,t,.048);engine.src.stop(t+.28);engine=null;
  }
  if(kind&&clips[kind]){
   if(!engine){
    engine={...source(kind,'drive',0,.85,true),kind};
    engine.src.start();
   }
   const rev=Math.abs(v.speed)/(v.quad?124:108);
   engine.src.playbackRate.setTargetAtTime((v.quad?.84:.74)+rev*1.03,t,.12);
   engine.gain.setTargetAtTime(.51+rev*.57,t,.1);
  }
  if(m.driving||paused){moving=false;wasJump=false;return}
  if(m.jump&&!wasJump)cue('jump',m.jump.vault?.89:1);
  if(!m.jump&&wasJump)cue('land');
  wasJump=!!m.jump;
  const step=Math.floor(m.phase/Math.PI);
  if(!m.jump&&m.stride>.22){
   if(!moving||lastStep!==step){
    const grass=surfaceAt(m.x,m.z).type==='grass';
    const rate=(step%2?1.06:.96)+m.stride*.17;
    cue(grass?'grass':'gravel',rate,.76);
    if(grass)cue('gravel',rate,.24);
    lastStep=step;
   }
   moving=true;
  }else moving=false;
 }
 function impact(speed){
  if(speed>12&&ac&&ac.currentTime-lastHit>.55){cue('impact',.72,Math.min(1.4,speed/45));lastHit=ac.currentTime}
 }
 open.onclick=()=>{keys.clear();releaseStick();panel.showModal();open.blur()};
 panel.querySelector('button').onclick=()=>panel.close();
 panel.onclick=e=>{if(e.target===panel){
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
 }};
 panel.onclose=()=>{keys.clear();open.blur()};
 mute.onclick=()=>{prefs.muted=!prefs.muted;refresh()};
 document.querySelector('#defaultMix').onclick=()=>{Object.assign(prefs,defaults);refresh()};
 window.addEventListener('keydown',e=>{
  if(panel.open){e.stopImmediatePropagation();return}
  if(e.key.toLowerCase()==='v'&&!e.repeat){prefs.muted=!prefs.muted;refresh()}
 },true);
 document.addEventListener('click',e=>{if(e.target.closest('button:not(#use):not(#jump):not([data-key])'))cue('tap')});
 refresh();
 return {tick,cue,impact,panel,music};
}
