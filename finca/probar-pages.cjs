const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const root='public/';
const server=http.createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1);
 if(!/^(index\.html|assets\/[a-z0-9.-]+)$/.test(name)||!fs.existsSync(root+name))return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':({'html':'text/html; charset=utf-8','jpg':'image/jpeg','mp3':'audio/mpeg'})[name.split('.').pop()]||'application/octet-stream'});
 res.end(fs.readFileSync(root+name));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:785}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(!r.ok()) errors.push(r.url())});
 await page.addInitScript(()=>{
  window.count=0;const orig=AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData=async function(...args){const b=await orig.apply(this,args);window.count++;return b};
 });
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.click('#play');
 await page.waitForSelector('body.walking #use.ready');
 await page.waitForFunction(()=>window.count===9);
 await page.click('#use');await page.waitForSelector('body:not(.walking)');
 await page.click('#home');await page.click('#play');
 assert(!/\bfinca\b/i.test(await page.locator('main').textContent()));
 assert.equal(await page.locator('#result button').textContent(),'Volver al mapa');
 await page.selectOption('#sites','12');await page.click('#use.talking');await page.locator('#choices button').first().click();await page.waitForSelector('#quest');
 await page.click('#leave');
 assert.equal(await page.evaluate(async()=>{
 const urls=Array.from({length:36},(_,i)=>'assets/tiles-'+i+'.jpg');
 await Promise.all(urls.map(async url=>{const img=new Image();img.src=url;await img.decode()}));
 return urls.length;
 }),36);
 assert.deepEqual(errors,[]);
 console.log('Pages OK: Chrome, 36 imágenes, 9 audios, menú, carro, misión, textos.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
