import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Script} from 'node:vm';
const read=file=>readFileSync(file,'utf8').replaceAll('\r','');
const src=file=>read(file).replace(/^import .*;$/gm,'').replaceAll('export ','');
const game=src('game.js').replaceAll('física','terreno').replace('Math.min(3.2,targetZoom','Math.min(4.5,targetZoom');
function part(a,b){
 const start=game.indexOf(a),end=game.indexOf(b,start);
 if(start<0||end<0)throw Error(a);
 return game.slice(start,end)
}
const web=process.argv.includes('--pages');
const out=web?'public':'dist';
mkdirSync(out,{recursive:true});
if(web)mkdirSync(out+'/assets',{recursive:true});
function asset(file,bytes=readFileSync('finca/'+file)){
 if(!web)return (file.endsWith('.jpg')?'data:image/jpeg;base64,':'')+bytes.toString('base64');
 if(bytes.length>25*1024*1024)throw Error('Archivo demasiado grande '+file);
 const name='assets/'+file.replaceAll('/','-').replace('.gz','.bin');
 writeFileSync(out+'/'+name,bytes);
 return name;
}
const js=`(async()=>{
 async function readAsset(s){
  if(!s.startsWith('assets/'))return Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
  const response=await fetch(s);
  if(!response.ok)throw Error('No se pudo descargar '+s);
  return response.arrayBuffer();
 }
 async function decode(s){
  const b=await readAsset(s);
  const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer())
 }
 const map=new Image();map.src="${asset('juego.jpg')}";
 const tiles=${JSON.stringify(Array.from({length:36},(_,i)=>asset('tiles/'+i+'.jpg')))};
 ${src('finca/detalle.js')}
 const [depthData,terrainBytes]=await Promise.all([
   decode("${asset('profundidad.gz')}"),
   decode("${asset('campo.bin',gzipSync(read('finca/campo.json')))}"),
   map.decode()
 ]);
 const data=JSON.parse(new TextDecoder().decode(terrainBytes));
 ${src('finca/terreno.js')}
 const {MAP,project,surfaceAt,solids}=makeFarm(data);
 ${src('world.js').split('// Separating axis')[1].split('\n').slice(1).join('\n')}
 ${src('vehicle.js')}
 function scenicDrive(surfaceAt,MAP,contact){
 ${src('vehicle.js')}
 return advanceVehicle;
 }
 ${src('finca/laderas.js')}
 ${src('car3d.js').replace('vec4(.045,.08,.06,.32)','vec4(.07,.12,.1,.22)')}
 ${part('const canvas','const renderer')}
 ${part('const ui','const car =')}
 ${part("window.addEventListener('keydown'",'  if(car.z>900').replace('hold:keys','hold:parked,handbrake:keys.has("hand")||keys')}
 ${part('  ui.speed.textContent','  ui.progress.style').replace('Math.abs(car.speed)','Math.hypot(car.speed,car.slide)*1.15*3.6/U')}
 }
 ${src('finca/malla.js')}
 ${src('finca/articulaciones.js')}
 ${src('finca/cuadra.js')}
 ${src('finca/monica.js')}
 ${src('finca/caminar.js')}
 ${src('finca/carino.js')}
 ${src('finca/animal.js')}
 ${src('finca/mascotas.js')}
 ${src('finca/dialogos.js')}
 ${src('finca/familia.js')}
 ${src('finca/sonido.js')}
 const sound=farmAudio(${JSON.stringify(Object.fromEntries(['tarde','carrera','buscar','arreo','aire','cuadra','motor','efectos','gato'].map(n=>[n,asset('audio/'+n+'.mp3')])) )});
 ${src('finca/portones.js')}
 ${src('finca/vacas.js')}
 ${src('finca/rutas.js')}
 ${src('finca/retos.js')}
 ${src('finca/menu.js')}
 ${src('finca/recorrido.js')}
})().catch(e=>{document.querySelector('#load').textContent='No se pudo cargar el mapa · '+e.message;console.error(e)})`;
new Script(js);
const html=read('finca/plantilla.html').replace(/<title>.*<\/title>/,'<title>Monita Valley</title>').replaceAll('física','terreno')
 .replace(/<div class="brand">.*<\/div>/,'<div class="brand">Monita Valley</div><button class="ghost" id="home">Menú</button>')
 .replace('<link rel="stylesheet" href="styles.css" />','<style>'+read('styles.css')+`
 #overview{margin-right:8px}.topbar{align-items:center}.brand{font-size:14px}
 @media(max-width:450px){.brand-icon{display:none}.ghost{padding:8px}.brand{font-size:12px}}
 #sites{background:#26473c;color:white;border:1px solid #b2cbb599;padding:8px;border-radius:8px;pointer-events:auto;width:100%}
 #load{position:absolute;inset:0;background:#142c27;display:grid;place-items:center;color:#ffdfad;font-weight:700}
 @media(max-width:700px),(max-height:520px){.mission p,.mission strong{display:none}.mission{width:195px}}
 ${read('finca/pie.css')}${read('finca/retos.css')}${read('finca/menu.css')}</style>`)
 .replace('</main>',read('finca/pie.html')+read('finca/retos.html')+read('finca/menu.html')+'</main>')
 .replace('<div class="pedals">','<div class="pedals"><button data-key="hand" aria-label="Freno de mano">MANO</button>')
 .replace('R reiniciar','E bajar · R reiniciar')
 .replace('Carro 3D','Mónica y carro')
 .replace('<button id="debug"','<button class="ghost" id="overview">Mapa</button><button class="ghost" id="sound" aria-label="Configurar sonido" title="Sonido · V para silenciar"><svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/><path class="off" d="m16 10 5 5m0-5-5 5"/></svg></button><button id="debug"')
 .replace(/RECORRIDO DE PRUEBA[\s\S]*?<\/section>/,`PUNTO DE PARTIDA</span><strong id="mission-title"></strong><p id="mission-copy"></p><select id="sites" aria-label="Ir a otro lugar"></select></section>`)
 .replace('<script type="module" src="game.js"></script>',()=>'<div id="load">Preparando el mapa…</div><script>'+js+'</script>');
const target=out+(web?'/index.html':'/finca.html');
if(web){
 if(!html.includes('<title>Monita Valley</title>')||!html.includes('id="play"')||html.includes('PRUEBA TÉCNICA'))throw Error('Entrada web incorrecta');
 writeFileSync(out+'/_redirects','/public/ / 302\n/public / 302\n');
 if(Buffer.byteLength(html)>25*1024*1024)throw Error('HTML demasiado grande');
 writeFileSync(out+'/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n');
 writeFileSync(out+'/404.html','<!doctype html><html lang="es"><meta charset="utf-8"><title>Monita Valley</title><a href="/">Volver a Monita Valley</a></html>');
}
writeFileSync(target,html);
console.log(target,Math.round(Buffer.byteLength(html)/1024),'KiB');
